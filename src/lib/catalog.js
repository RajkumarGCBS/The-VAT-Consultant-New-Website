// The firm's service catalogue. Loaded into the `services` table by `npm run seed`.
// Edit names and descriptions here, then run the seed again (it updates existing rows).
const CATALOG = {
  'VAT': [
    ['vat-registration', 'VAT Registration', 'Register your business under VAT with the FTA.'],
    ['vat-deregistration', 'VAT De-Registration', 'Cancel your VAT registration when it is no longer needed.'],
    ['vat-return-filing', 'VAT Return Filing', 'Accurate, on-time VAT returns.'],
    ['vat-amendment', 'VAT Amendment', 'Update your VAT registration details.'],
    ['vat-audit', 'VAT Audit', 'A full review of your VAT records.'],
    ['vat-refund', 'VAT Refund', 'Claim back the VAT you are entitled to.'],
  ],
  'Corporate Tax': [
    ['ct-implementation', 'CT Implementation', 'Set up books and processes for Corporate Tax.'],
    ['ct-advisory', 'CT Advisory', 'Advice on structure, free zone status and growth.'],
    ['ct-registration', 'CT Registration', 'Register for UAE Corporate Tax.'],
    ['ct-filing', 'CT Filing', 'Prepare and file your Corporate Tax return.'],
  ],
  'E-invoicing': [
    ['einvoicing-readiness', 'E-invoicing Readiness', 'Gap review, provider selection and go-live support.'],
  ],
  'Excise Tax': [
    ['excise-registration', 'Excise Tax Registration', 'Register if you import, produce or store excise goods.'],
    ['excise-returns', 'Excise Returns', 'Timely excise returns with full records.'],
  ],
  'Accounting': [
    ['bookkeeping', 'Bookkeeping', 'Clean, reconciled books every month.'],
    ['outsourced-cfo', 'Outsourced CFO', 'Senior finance leadership, part-time.'],
    ['internal-audit', 'Internal Audit', 'Review of controls, processes and risks.'],
    ['external-audit', 'External Audit', 'Certified external audit support.'],
    ['inventory-audit', 'Inventory Audit', 'Verify stock levels and valuations.'],
    ['backlog-accounting', 'Backlog Accounting', 'Catch up on pending periods.'],
  ],
  'ESR': [
    ['esr-notification', 'ESR Notification', 'Submit your Economic Substance notification.'],
    ['esr-registration', 'ESR Registration', 'Register under the ESR rules.'],
    ['esr-filing', 'ESR Filing', 'Prepare and file your substance report.'],
  ],
  'More services': [
    ['goaml-registration', 'goAML Registration', 'Register on goAML for AML compliance.'],
    ['tax-residency', 'Tax Residency Certificate', 'Get your Tax Residency Certificate.'],
    ['customs-registration', 'Customs Registration', 'Register with UAE customs to import and export.'],
    ['business-setup', 'Business Setup', 'Start your UAE company end to end.'],
    ['company-liquidation', 'Company Liquidation', 'Close your company with taxes settled.'],
  ],
};

function catalogRows() {
  const rows = [];
  let order = 0;
  for (const [category, items] of Object.entries(CATALOG)) {
    for (const [code, name, description] of items) {
      rows.push({ code, category, name, description, sort_order: order++ });
    }
  }
  return rows;
}

module.exports = { CATALOG, catalogRows };
