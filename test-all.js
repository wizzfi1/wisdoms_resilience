require('dotenv').config();

process.env.PORT = '3099';
process.env.LOG_APP_REQUEST = '0';
require('./app');

const CreatorCard = require('@app/models/creator-card');

const http = require('http');

function request(method, path, body) {
  return new Promise((resolve) => {
    const b = body ? JSON.stringify(body) : null;
    const opts = {
      host: 'localhost',
      port: 3099,
      path,
      method,
      headers: { 'Content-Type': 'application/json' },
    };
    if (b) opts.headers['Content-Length'] = Buffer.byteLength(b);
    const req = http.request(opts, (res) => {
      let data = '';
      res.on('data', (d) => {
        data += d;
      });
      res.on('end', () => resolve({ status: res.statusCode, body: JSON.parse(data) }));
    });
    if (b) req.write(b);
    req.end();
  });
}

let passes = 0;
let fails = 0;

function check(name, condition, got, expected) {
  if (condition) {
    console.log('  PASS', name);
    passes++;
  } else {
    console.log('  FAIL', name, '| got:', JSON.stringify(got), '| expected:', expected);
    fails++;
  }
}

setTimeout(async () => {
  await CreatorCard.deleteMany({});
  console.log('\n--- Running all 16 assessment test cases ---\n');

  // TC1: Full creation
  let r = await request('POST', '/creator-cards', {
    title: 'George Cooks',
    description: 'Weekly cooking podcast',
    slug: 'george-cooks',
    creator_reference: 'crt_8f2k1m9x4p7w3q5z',
    links: [{ title: 'YouTube', url: 'https://youtube.com/@georgecooks' }],
    service_rates: {
      currency: 'NGN',
      rates: [{ name: 'IG Story Post', description: 'One story mention', amount: 5000000 }],
    },
    status: 'published',
  });
  console.log('TC1: Full creation');
  check('  status 200', r.status === 200, r.status, '200');
  check('  has id (not _id)', r.body.data.id && !r.body.data._id, r.body.data, 'id not _id');
  check(
    '  access_type defaults to public',
    r.body.data.access_type === 'public',
    r.body.data.access_type,
    'public'
  );
  check('  access_code is null', r.body.data.access_code === null, r.body.data.access_code, 'null');
  check('  deleted is null', r.body.data.deleted === null, r.body.data.deleted, 'null');
  check(
    '  success message',
    r.body.message === 'Creator Card Created Successfully.',
    r.body.message,
    'Creator Card Created Successfully.'
  );

  // TC2: Slug auto-generation
  r = await request('POST', '/creator-cards', {
    title: 'Ada Designs Things',
    creator_reference: 'crt_a1b2c3d4e5f6g7h8',
    status: 'published',
  });
  console.log('\nTC2: Slug auto-generation');
  check('  status 200', r.status === 200, r.status, '200');
  check(
    '  slug = ada-designs-things',
    r.body.data.slug === 'ada-designs-things',
    r.body.data.slug,
    'ada-designs-things'
  );

  // TC3: Private card creation
  r = await request('POST', '/creator-cards', {
    title: 'VIP Rate Card',
    creator_reference: 'crt_x9y8z7w6v5u4t3s2',
    status: 'published',
    access_type: 'private',
    access_code: 'A1B2C3',
  });
  console.log('\nTC3: Private card creation');
  check('  status 200', r.status === 200, r.status, '200');
  check(
    '  access_code returned',
    r.body.data.access_code === 'A1B2C3',
    r.body.data.access_code,
    'A1B2C3'
  );

  // TC4: Retrieve public published card
  r = await request('GET', '/creator-cards/george-cooks', null);
  console.log('\nTC4: Retrieve public published card');
  check('  status 200', r.status === 200, r.status, '200');
  check(
    '  no access_code in response',
    !('access_code' in r.body.data),
    r.body.data,
    'no access_code'
  );
  check('  has id not _id', r.body.data.id && !r.body.data._id, r.body.data, 'id not _id');
  check(
    '  message correct',
    r.body.message === 'Creator Card Retrieved Successfully.',
    r.body.message,
    'Creator Card Retrieved Successfully.'
  );

  // TC5: Private card with correct pin
  r = await request('GET', '/creator-cards/vip-rate-card?access_code=A1B2C3', null);
  console.log('\nTC5: Private card with correct pin');
  check('  status 200', r.status === 200, r.status, '200');
  check(
    '  no access_code in response',
    !('access_code' in r.body.data),
    r.body.data,
    'no access_code'
  );

  // TC6: Delete a card
  r = await request('DELETE', '/creator-cards/ada-designs-things', {
    creator_reference: 'crt_a1b2c3d4e5f6g7h8',
  });
  console.log('\nTC6: Delete a card');
  check('  status 200', r.status === 200, r.status, '200');
  check(
    '  deleted is a number',
    typeof r.body.data.deleted === 'number',
    r.body.data.deleted,
    'number'
  );
  check(
    '  access_code in delete response',
    'access_code' in r.body.data,
    r.body.data,
    'access_code present'
  );
  check(
    '  message correct',
    r.body.message === 'Creator Card Deleted Successfully.',
    r.body.message,
    'Creator Card Deleted Successfully.'
  );

  // TC7: Duplicate slug
  r = await request('POST', '/creator-cards', {
    title: 'Another George',
    slug: 'george-cooks',
    creator_reference: 'crt_m1n2b3v4c5x6z7l8',
    status: 'published',
  });
  console.log('\nTC7: Duplicate slug');
  check('  status 400', r.status === 400, r.status, '400');
  check('  code SL02', r.body.code === 'SL02', r.body.code, 'SL02');

  // TC8: Missing access_code on private card
  r = await request('POST', '/creator-cards', {
    title: 'Secret Card',
    creator_reference: 'crt_q1w2e3r4t5y6u7i8',
    status: 'published',
    access_type: 'private',
  });
  console.log('\nTC8: Missing access_code on private card');
  check('  status 400', r.status === 400, r.status, '400');
  check('  code AC01', r.body.code === 'AC01', r.body.code, 'AC01');

  // TC9: access_code on public card
  r = await request('POST', '/creator-cards', {
    title: 'Public Card',
    creator_reference: 'crt_q1w2e3r4t5y6u7i8',
    status: 'published',
    access_type: 'public',
    access_code: 'A1B2C3',
  });
  console.log('\nTC9: access_code on public card');
  check('  status 400', r.status === 400, r.status, '400');
  check('  code AC05', r.body.code === 'AC05', r.body.code, 'AC05');

  // TC10: Bad status enum
  r = await request('POST', '/creator-cards', {
    title: 'Bad Status Card',
    creator_reference: 'crt_q1w2e3r4t5y6u7i8',
    status: 'archived',
  });
  console.log('\nTC10: Bad status enum (framework validation)');
  check('  status 400', r.status === 400, r.status, '400');

  // TC11: GET non-existent card
  r = await request('GET', '/creator-cards/does-not-exist-123', null);
  console.log('\nTC11: GET non-existent card');
  check('  status 404', r.status === 404, r.status, '404');
  check('  code NF01', r.body.code === 'NF01', r.body.code, 'NF01');

  // TC12: GET draft card
  const draftCreate = await request('POST', '/creator-cards', {
    title: 'My Draft Card',
    creator_reference: 'crt_d1r2a3f4t5c6a7r8',
    status: 'draft',
  });
  r = await request('GET', `/creator-cards/${draftCreate.body.data.slug}`, null);
  console.log('\nTC12: GET draft card');
  check('  status 404', r.status === 404, r.status, '404');
  check('  code NF02', r.body.code === 'NF02', r.body.code, 'NF02');

  // TC13: Private card without pin
  r = await request('GET', '/creator-cards/vip-rate-card', null);
  console.log('\nTC13: Private card without pin');
  check('  status 403', r.status === 403, r.status, '403');
  check('  code AC03', r.body.code === 'AC03', r.body.code, 'AC03');

  // TC14: Private card with wrong pin
  r = await request('GET', '/creator-cards/vip-rate-card?access_code=WRONG1', null);
  console.log('\nTC14: Private card with wrong pin');
  check('  status 403', r.status === 403, r.status, '403');
  check('  code AC04', r.body.code === 'AC04', r.body.code, 'AC04');

  // TC15: Delete non-existent card
  r = await request('DELETE', '/creator-cards/does-not-exist-123', {
    creator_reference: 'crt_q1w2e3r4t5y6u7i8',
  });
  console.log('\nTC15: Delete non-existent card');
  check('  status 404', r.status === 404, r.status, '404');
  check('  code NF01', r.body.code === 'NF01', r.body.code, 'NF01');

  // TC16: GET deleted card returns NF01
  r = await request('GET', '/creator-cards/ada-designs-things', null);
  console.log('\nTC16: GET deleted card');
  check('  status 404', r.status === 404, r.status, '404');
  check('  code NF01 (not NF02)', r.body.code === 'NF01', r.body.code, 'NF01');

  console.log('\n--- Results:', passes, 'passed,', fails, 'failed ---\n');
  process.exit(fails > 0 ? 1 : 0);
}, 5000);
