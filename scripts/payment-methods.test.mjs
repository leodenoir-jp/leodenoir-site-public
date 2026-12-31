import { test } from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const { build } = createRequire(require.resolve("vite/package.json"))("esbuild");

async function load(entry, define = {}) {
  const result = await build({
    entryPoints: [entry],
    bundle: true,
    write: false,
    platform: "node",
    format: "cjs",
    define
  });
  const module = { exports: {} };
  new Function("module", "exports", result.outputFiles[0].text)(module, module.exports);
  return module.exports;
}

const { isPayPalPaymentLink, isPaymentCurrencySupported } = await load("shared/paymentMethods.ts");
const { getPaymentPricingBreakdown } = await load("src/config/paymentPricing.ts", { "import.meta.env": "{}" });
const { japaneseLessonMenus, englishPronunciationMenus } = await load("src/data/platform.ts");
const { tutorBankOfferEmail } = await load("shared/tutorBankOffer.ts");

test("tutor bank offers quote the negotiated amount in the chosen currency and escape the instructions", () => {
  for (const [currency, unitPrice, total] of [["JPY", 5600, "JPY 44,800"], ["USD", 28, "USD 224"]]) {
    for (const language of ["ja", "en", "zh-Hant"]) {
      const mail = tutorBankOfferEmail({ currency, unitPrice, language, duration: 50, quantity: 8, studentId: "STU-TEST", course: "Lesson", name: "Test", instructions: "Bank\nBranch <A>" });
      assert.ok(mail.text.includes(total) && mail.html.includes(total));
      assert.ok(mail.html.includes("Bank<br>Branch &lt;A&gt;"));
      assert.ok(mail.text.includes("STU-TEST"));
    }
  }
});

test("new payment links reject PayPal hosts without blocking PayPay", () => {
  assert.equal(isPayPalPaymentLink("https://www.paypal.com/invoice/payerView/details"), true);
  assert.equal(isPayPalPaymentLink("https://paypal.me/example"), true);
  assert.equal(isPayPalPaymentLink("https://py.pl/example"), true);
  assert.equal(isPayPalPaymentLink("https://paypal.com.evil.example/pay"), false);
  assert.equal(isPayPalPaymentLink("https://paypay.ne.jp/example"), false);
});

test("removing PayPal as a choice leaves the selling price unchanged", () => {
  for (const basePrice of [12, 25, 35, 240, 420]) {
    for (const currency of ["USD", "JPY"]) {
      assert.equal(
        getPaymentPricingBreakdown(basePrice, "PayPay", currency).finalCustomerPrice,
        getPaymentPricingBreakdown(basePrice, "PayPal", currency).finalCustomerPrice
      );
    }
  }
});

test("PayPay purchase offers can be billed only in JPY", () => {
  assert.equal(isPaymentCurrencySupported("PayPay", "JPY"), true);
  assert.equal(isPaymentCurrencySupported("PayPay", "USD"), false);
  assert.equal(isPaymentCurrencySupported("BankTransfer", "USD"), true);
  assert.equal(isPaymentCurrencySupported("BankTransfer", "JPY"), true);
});

test("Japanese lessons use fixed USD prices or intensive starting rates without processing adjustments", () => {
  const expectedPrices = {
    "jp-trial": 15,
    "jp-free-talk": 35,
    "jp-daily-conversation": 44,
    "jp-travel-conversation": 44,
    "jp-business-negotiation": 46,
    "jp-business-conversation": 44,
    "jp-business-writing": 44,
    "jp-business-presentation": 46,
    "jp-expat-prep": 46,
    "jp-intensive-interview": 50,
    "jp-intensive-presentation": 50,
    "jp-intensive-exhibition": 50,
    "jp-study-abroad": 44,
    "jp-jlpt-n5": 35,
    "jp-jlpt-n4-n2": 44,
    "jp-jlpt-n1": 46
  };

  assert.equal(japaneseLessonMenus.length, Object.keys(expectedPrices).length);
  for (const menu of japaneseLessonMenus) {
    assert.equal(menu.currency, "USD");
    assert.equal(menu.unitPrice, expectedPrices[menu.id], menu.id);
    assert.equal(Boolean(menu.priceOnRequest), menu.id.startsWith("jp-intensive-"));
    if (menu.priceOnRequest) assert.deepEqual(menu.previousUnitPrices, [38, 46]);
    assert.equal(menu.pricingReferenceRate, 0);
    for (const count of menu.purchaseCounts) {
      const total = expectedPrices[menu.id] * count;
      for (const method of ["PayPay", "BankTransfer"]) {
        assert.equal(getPaymentPricingBreakdown(menu.unitPrice * count, method, menu.currency, menu.pricingReferenceRate).finalCustomerPrice, total, menu.id);
      }
    }
    if (menu.id !== "jp-trial") {
      assert.equal(menu.unitMinutes, 50);
      assert.deepEqual(menu.purchaseCounts, [1, 4, 8, 10, 12, 20], menu.id);
    }
  }
  const trial = japaneseLessonMenus.find(menu => menu.id === "jp-trial");
  assert.deepEqual(trial.durations, [25]);
  assert.deepEqual(trial.purchaseCounts, [1]);
  assert.equal(trial.unitMinutes, 25);
});

test("Japanese prices in terms and commercial disclosures match the catalog", async () => {
  const { legalPages } = await load("src/data/legal.ts", { "import.meta.env": "{}" });
  for (const slug of ["terms", "specified-commercial-transactions"]) {
    const content = JSON.stringify(legalPages.find(page => page.slug === slug).body);
    for (const amount of [15, 35, 44, 46]) assert.ok(content.includes(amount + " USD"), slug);
    assert.ok(content.includes("50USDから相談"), slug);
  }
});

test("English pronunciation coaching charges the stated JPY package rates without PayPal adjustment", () => {
  const expected = { "en-single": [1, 5600], "en-five": [5, 5500], "en-ten": [10, 5200] };
  for (const menu of englishPronunciationMenus) {
    if (menu.id === "en-trial") {
      assert.equal(menu.unitPrice, 2500);
      continue;
    }
    const [quantity, unitPrice] = expected[menu.id];
    assert.equal(menu.unitPrice, unitPrice);
    assert.deepEqual(menu.purchaseCounts, [quantity]);
    const total = unitPrice * quantity;
    const pricing = getPaymentPricingBreakdown(total, "PayPay", "JPY", menu.pricingReferenceRate);
    assert.equal(pricing.pricingReferenceRate, 0);
    assert.equal(pricing.finalCustomerPrice, total);
  }
});
