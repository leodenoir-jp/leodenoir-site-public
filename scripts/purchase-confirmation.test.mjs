import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { PGlite } from '@electric-sql/pglite';

test('payment confirmation grants credits once, preserves balances, and isolates students and lesson kinds', async () => {
  const db = new PGlite();
  try {
    await db.exec(`
      create role anon; create role authenticated; create role service_role;
      create table students(id uuid primary key);
      create table lesson_packages(id uuid primary key default gen_random_uuid(),student_id uuid references students,
        lesson_kind text,lesson_menu_id text,package_label text,currency text,unit_price numeric,
        purchased_lessons integer,remaining_lessons integer check(remaining_lessons>=0),purchased_at timestamptz default now());
      create table lesson_purchase_offers(id uuid primary key,student_id uuid references students,lesson_kind text,
        lesson_menu_id text,package_label text,currency text,unit_price numeric,quantity integer,
        status text,paid_at timestamptz,updated_at timestamptz);
      insert into students values('11111111-1111-4111-8111-111111111111'),('22222222-2222-4222-8222-222222222222');
    `);
    const sql = await readFile('supabase/migrations/20261129_purchase_credit_confirmation.sql','utf8');
    await db.exec(sql);
    await db.exec(sql);
    const student='11111111-1111-4111-8111-111111111111';
    const other='22222222-2222-4222-8222-222222222222';
    const add = async(id, kind, quantity, status='pending_payment',owner=student) => db.query(
      'insert into lesson_purchase_offers values($1,$2,$3,$4,$5,$6,$7,$8,$9,null,null)',
      [id,owner,kind,kind+'-50','Custom 50 minutes','USD',28,quantity,status]);
    const confirm=async id=>(await db.query('select confirm_lesson_purchase($1) as granted',[id])).rows[0].granted;
    const balance=async()=> (await db.query('select lesson_kind,purchased_lessons,remaining_lessons from lesson_packages where student_id=$1 order by lesson_kind',[student])).rows;
    const ids=Array.from({length:5},(_,i)=>`33333333-3333-4333-8333-33333333333${i}`);
    await add(ids[0],'japanese',15);
    assert.equal(await confirm(ids[0]),true);
    assert.equal(await confirm(ids[0]),false);
    await db.query('update lesson_packages set remaining_lessons=12 where student_id=$1',[student]);
    await add(ids[1],'japanese',4);
    await confirm(ids[1]);
    await add(ids[2],'english',8);
    await confirm(ids[2]);
    assert.deepEqual(await balance(),[
      {lesson_kind:'english',purchased_lessons:8,remaining_lessons:8},
      {lesson_kind:'japanese',purchased_lessons:19,remaining_lessons:16}
    ]);
    await add(ids[3],'japanese',12,'cancelled');
    await assert.rejects(confirm(ids[3]),/not pending/);
    await add(ids[4],'japanese',12,'pending_payment',other);
    await confirm(ids[4]);
    assert.equal((await balance())[1].purchased_lessons,19);
    await assert.rejects(confirm('44444444-4444-4444-8444-444444444444'),/not found/);
    assert.equal((await db.query("select has_function_privilege('anon','confirm_lesson_purchase(uuid)','execute') as allowed")).rows[0].allowed,false);
  } finally { await db.close(); }
});
