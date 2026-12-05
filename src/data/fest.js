// Budget setup for Samagra 2026 and the "trap" transaction log: a realistic
// mix of honest claims and every kind of fraud the brief describes.

import { withCheckChar } from '../engine/gstin.js';
import { toPaise } from '../engine/money.js';

const V = {
  sound: { name: 'Sound Wave Rentals', gstin: withCheckChar('29AAKFS4821Q1Z') },
  lights: { name: 'Lumen Stage Lights', gstin: withCheckChar('29AAHFL7310M1Z') },
  decor: { name: 'Fresh Bloom Decor', gstin: withCheckChar('29ABCPF2207K1Z') },
  food: { name: 'Annapoorna Caterers', gstin: withCheckChar('29AAJFA5512D1Z') },
  print: { name: 'Kalpana Flex & Print', gstin: withCheckChar('29AAMFK9034R1Z') },
  trophy: { name: 'Trophy Point', gstin: withCheckChar('29ADPPT6618H1Z') },
  tempo: { name: 'QuickMove Tempo Services', gstin: withCheckChar('29AAGFQ1475C1Z') },
};

// A GSTIN that looks right but has the wrong check character.
const real = withCheckChar('29AAQFR3021B1Z');
const FAKE_GSTIN = real.slice(0, 14) + (real[14] === '7' ? '3' : '7');

export function todayIST() {
  return new Date(Date.now() + 5.5 * 3600000).toISOString().slice(0, 10);
}

export const FEST_CONFIG = {
  festName: 'Samagra 2026',
  budgetStart: '2026-11-01',
  budgetEnd: '2026-12-15',
  today: todayIST(),
  signoffLimit: toPaise(5000),
  warnAt: 0.8,
  dateToleranceDays: 0,
  screenshotMatchBits: 10,
  categories: [
    { name: 'Stage & Sound', limit: toPaise(60000) },
    { name: 'Food & Hospitality', limit: toPaise(45000) },
    { name: 'Prizes', limit: toPaise(30000) },
    { name: 'Decor', limit: toPaise(25000) },
    { name: 'Printing', limit: toPaise(15000) },
    { name: 'Logistics', limit: toPaise(12000) },
  ],
  vendors: Object.values(V),
};

const c = (id, ref, claimant, group, v, category, amount, txnDate, receiptDate, claimedAt, note, extra = {}) => ({
  id, ref, claimant, group, vendor: v.name, gstin: v.gstin, category, amount: toPaise(amount),
  txnDate, receiptDate, claimedAt, note, ...extra,
});

export function trapDataset() {
  return [
    c('TX-1001', '412903117845', 'Rohan Iyer', 'Samagra Core', V.sound, 'Stage & Sound', '18000', '2026-11-03', '2026-11-03', '2026-11-03T18:20', 'PA system advance'),
    c('TX-1002', '412905220931', 'Ishita Rao', 'Decor Team', V.decor, 'Decor', '6500', '2026-11-05', '2026-11-05', '2026-11-05T19:02', 'Entrance arch'),
    c('TX-1003', '412907650013', 'Farhan Ali', 'Food Committee', V.food, 'Food & Hospitality', '12400.50', '2026-11-07', '2026-11-07', '2026-11-07T21:40', 'Volunteer lunch, day 1'),
    c('TX-1004', '412908334102', 'Sneha Kulkarni', 'Publicity Squad', V.print, 'Printing', '4200', '2026-11-08', '2026-11-08', '2026-11-08T17:15', 'Flex banners', { screenshot: 'samples/upi-kalpana.png' }),
    c('TX-1005', '412910478826', 'Divya Menon', 'Samagra Core', V.trophy, 'Prizes', '9800', '2026-11-10', '2026-11-10', '2026-11-10T12:30', 'Trophies, batch 1'),
    c('TX-1006', '412911902247', 'Kabir Shah', 'Samagra Core', V.tempo, 'Logistics', '3500', '2026-11-11', '2026-11-11', '2026-11-11T20:10', 'Equipment pickup', { screenshot: 'samples/upi-quickmove.png' }),
    c('TX-1007', '412907650013', 'Arjun Nair', 'Samagra Core', V.food, 'Food & Hospitality', '12400.50', '2026-11-07', '2026-11-07', '2026-11-12T09:05', 'Lunch reimbursement'),
    c('TX-1008', '412912563390', 'Rohan Iyer', 'Samagra Core', V.lights, 'Stage & Sound', '22000', '2026-11-12', '2026-11-12', '2026-11-12T22:45', 'Stage lighting rig'),
    c('TX-1009', '412919071164', 'Ishita Rao', 'Decor Team', V.decor, 'Decor', '3200', '2026-11-19', '2026-11-14', '2026-11-19T16:20', 'Fairy lights'),
    c('TX-1010', '412920388415', 'Meera Pillai', 'Food Committee', V.food, 'Food & Hospitality', '8600', '2026-11-20', '2026-11-20', '2026-11-20T21:05', 'Rehearsal dinner'),
    c('TX-1011', '412920915578', 'Arjun Nair', 'Samagra Core', V.food, 'Food & Hospitality', '8600', '2026-11-20', '2026-11-20', '2026-11-21T08:50', 'Dinner for team'),
    c('TX-1012', '412924150936', 'Kabir Shah', 'Publicity Squad', V.print, 'Printing', '2800', '2026-11-24', '2026-11-24', '2026-11-21T10:30', 'Standees'),
    c('TX-1013', '412922674401', 'Tanvi Desai', 'Decor Team', { name: 'Royal Event Supplies', gstin: FAKE_GSTIN }, 'Decor', '7450', '2026-11-22', '2026-11-22', '2026-11-22T19:40', 'Backdrop fabric'),
    c('TX-1014', '412923381257', 'Varun Hegde', 'Samagra Core', V.lights, 'Stage & Sound', '4950', '2026-11-23', '2026-11-23', '2026-11-23T18:00', 'Spotlights'),
    c('TX-1015', '412924409918', 'Varun Hegde', 'Samagra Core', V.lights, 'Stage & Sound', '4900', '2026-11-24', '2026-11-24', '2026-11-24T18:10', 'Spotlights, extra'),
    c('TX-1016', '412924776032', 'Divya Menon', 'Samagra Core', { name: 'Trophy Palace', gstin: V.trophy.gstin }, 'Prizes', '5600', '2026-11-24', '2026-11-24', '2026-11-24T20:30', 'Medals'),
    c('TX-1017', '412926108844', 'Arjun Nair', 'Samagra Core', V.tempo, 'Logistics', '3500', '2026-11-26', '2026-11-26', '2026-11-26T11:15', 'Return trip', { screenshot: 'samples/upi-quickmove-forwarded.jpg' }),
    c('TX-1018', '41290A781123', 'Kabir Shah', 'Samagra Core', V.tempo, 'Logistics', '2300', '2026-11-26', '2026-11-26', '2026-11-26T19:45', 'Chairs transport'),
    c('TX-1019', '410918552790', 'Farhan Ali', 'Food Committee', V.food, 'Food & Hospitality', '5200', '2026-10-18', '2026-10-18', '2026-11-27T13:00', 'Tasting session'),
    c('TX-1020', '412928240316', 'Rohan Iyer', 'Samagra Core', V.sound, 'Stage & Sound', '14000', '2026-11-28', '2026-11-28', '2026-11-28T17:30', 'PA system balance'),
    c('TX-1021', '412928611785', 'Ishita Rao', 'Decor Team', V.decor, 'Decor', '9000', '2026-11-28', '2026-11-28', '2026-11-28T20:00', 'Stage florals'),
    c('TX-1022', '412929307452', 'Meera Pillai', 'Food Committee', V.food, 'Food & Hospitality', '14000', '2026-11-29', '2026-11-29', '2026-11-29T21:20', 'Guest dinner'),
    c('TX-1023', '412930558019', 'Divya Menon', 'Samagra Core', V.trophy, 'Prizes', '15000', '2026-11-30', '2026-11-30', '2026-11-30T15:10', 'Trophies, batch 2'),
    c('TX-1024', '412901742263', 'Sneha Kulkarni', 'Publicity Squad', V.print, 'Printing', '7300', '2026-12-01', '2026-12-01', '2026-12-01T18:35', 'Posters and passes'),
    c('TX-1025', '412902963574', 'Rohan Iyer', 'Samagra Core', V.lights, 'Stage & Sound', '3800', '2026-12-02', '2026-12-02', '2026-12-02T19:50', 'Fog machine'),
    c('TX-1026', '412914205581', 'Kabir Shah', 'Samagra Core', V.tempo, 'Logistics', '2750', '2026-12-14', '2026-12-14', '2026-12-03T10:05', 'Teardown transport'),
    c('TX-1027', '412903459926', 'Tanvi Desai', 'Decor Team', V.decor, 'Decor', '6000', '2026-12-03', '2026-12-03', '2026-12-03T16:40', 'Flowers for main stage'),
    c('TX-1028', '412903780137', 'Kabir Shah', 'Samagra Core', V.tempo, 'Logistics', '2750', '2026-12-03', '2026-12-03', '2026-12-03T21:15', 'Sound kit transport'),
  ];
}

export const VENDORS = V;
