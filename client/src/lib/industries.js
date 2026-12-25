// The industries listed under "Industries" in the header, phone menu and
// footer. Each has its own page at /industries/<id>; `url` is the WhatsApp
// chat that page offers. `services` are names from lib/services.js.
// `blocks` and `faqs` use the same shape as the service pages
// ({ h, p, list, steps, subs, after }); the first block comes before the
// service cards, the rest after them.
const chat = (business) =>
  'https://wa.me/971567019408?text=' +
  encodeURIComponent(`Hello, I run a ${business} business in the UAE and need tax help.`);

export const industryPath = (id) => '/industries/' + id;

// The /industries overview page.
export const INDUSTRIES_PAGE = {
  img: '/assets/img/ind-overview.jpg',
  h1: 'Tax services for every UAE industry',
  intro: 'Every sector has its own VAT and Corporate Tax rules. Choose yours to see what matters most and how our consultants can help.',
  cardsH: 'Choose your industry',
  cardsP: 'Each page explains the VAT and Corporate Tax rules that matter most in that sector, the mistakes we see most often, and the services that help.',
  blocks: [
    {
      h: 'Why industry knowledge matters',
      p: [
        'UAE VAT and Corporate Tax apply to every business, but the details change from one sector to the next. A property developer, a clinic and an online shop can all charge 5% VAT, yet each has supplies that are zero-rated or exempt, and each has its own records to keep.',
        'Our consultants have worked with businesses in each of these sectors for many years. We know where the rules are strict, where errors usually happen, and how to set up your records so that your returns are right the first time.',
      ],
    },
    {
      h: 'How we work with you',
      steps: [
        'We learn how your business sells, buys and gets paid.',
        'We check which VAT rates, exemptions and Corporate Tax rules apply to you.',
        'We register you with the FTA and set up your records correctly.',
        'We prepare and file your returns, and keep you up to date when the rules change.',
      ],
    },
  ],
  faqs: [
    ['My industry is not listed. Can you still help?', 'Yes. These are the sectors we are asked about most often, but we work with businesses of every kind. Message us on WhatsApp or call our office and tell us what your business does.'],
    ['Do the same VAT rules apply in every emirate?', 'Yes. VAT and Corporate Tax are federal taxes, so the same law applies in all seven emirates. Some free zones are designated zones, which have special VAT rules for goods.'],
    ['Is the first consultation free?', 'Yes. Your first consultation with one of our tax experts is free, and there is no obligation to use our services afterwards.'],
  ],
};

export const INDUSTRIES = [
  {
    id: 'trading', name: 'Trading & distribution', desc: 'Import VAT, customs and refunds', url: chat('Trading and distribution'),
    img: '/assets/img/ind-trading.jpg',
    h1: 'VAT and customs for trading companies',
    intro: 'Traders move goods across borders every day, and each shipment has VAT, customs and record-keeping consequences. We keep your imports, exports and returns in order.',
    blocks: [
      {
        h: 'Tax rules for trading businesses',
        p: [
          'Trading and distribution companies buy and sell large volumes of goods, often across borders. This means VAT applies at several points: when goods are imported, when they are sold in the UAE, and when they are exported.',
        ],
        list: [
          'VAT at 5% applies to sales of goods within the UAE.',
          'VAT-registered importers account for import VAT in their VAT return under the reverse charge, so it does not have to be paid in cash at the border.',
          'Exports of goods can be zero-rated when you keep the right export evidence.',
          'You need a customs code from the customs authority in your emirate to import or export.',
          'Customs duty, usually 5% of the CIF value, is charged on most imports from outside the GCC.',
          'Accurate stock records support both your VAT returns and your Corporate Tax return.',
        ],
      },
      {
        h: 'Common mistakes we fix for traders',
        subs: [
          {
            h: 'Import VAT left out of the return',
            p: ['Import VAT must be declared in the VAT return for the period in which the goods were imported. If it is missing, you can lose the input VAT you were entitled to recover and face penalties for an incorrect return.'],
          },
          {
            h: 'Missing export evidence',
            p: ['To zero-rate an export, you must keep official or commercial evidence that the goods left the UAE, usually within 90 days of the supply. Without it, the sale is taxed at 5%.'],
          },
          {
            h: 'Stock that does not match the books',
            p: ['Differences between physical stock and your accounting records raise questions in an FTA audit. Regular stock counts and reconciliations prevent this.'],
          },
        ],
      },
      {
        h: 'Designated zones and excise goods',
        p: [
          'Goods moved between designated zones, or stored in them, can be outside the scope of UAE VAT if strict conditions are met. Goods moved from a designated zone to the mainland are treated as imports.',
          'If you import, produce or store excise goods such as tobacco, energy drinks or sweetened drinks, you must register for Excise Tax before you start trading in them.',
        ],
      },
    ],
    faqs: [
      ['Do I pay VAT on imports at the port?', 'If you are VAT-registered and have linked your customs code to your VAT number, you normally report import VAT in your VAT return instead of paying it at the port. Businesses that are not VAT-registered usually pay it at the time of import.'],
      ['Can I recover VAT on goods I import?', 'Yes, if the goods are used for taxable sales and you hold the import declaration and related documents. The import VAT and the recovery normally appear in the same return.'],
      ['What evidence do I need for an export?', 'You need official evidence, such as an exit certificate from customs, or commercial evidence, such as an airway bill or bill of lading, showing that the goods left the UAE.'],
      ['Do I need a customs code if I only sell in the UAE?', 'You need a customs code if you import goods yourself. If a supplier imports the goods and sells them to you in the UAE, you do not need one.'],
    ],
    services: ['VAT Registration', 'VAT Return Filing', 'VAT Refund', 'Custom Registration', 'Excise Tax Registration', 'Inventory Audit'],
  },
  {
    id: 'real-estate', name: 'Real estate', desc: 'VAT on residential and commercial property', url: chat('Real estate'),
    img: '/assets/img/ind-real-estate.jpg',
    h1: 'VAT and Corporate Tax for real estate',
    intro: 'Property is one of the most detailed areas of UAE VAT. The type of building and the type of sale decide the rate. We help developers, landlords and brokers get it right.',
    blocks: [
      {
        h: 'How VAT applies to property',
        p: [
          'The VAT treatment of property depends on whether it is residential or commercial, whether it is new, and whether it is sold or leased. Getting the category wrong affects the VAT you charge and the VAT you can recover on your costs.',
        ],
        list: [
          'The first supply of a new residential building, within 3 years of completion, can be zero-rated.',
          'Later sales and leases of residential property are generally exempt from VAT.',
          'Commercial property sales and leases are taxed at 5%.',
          'Bare land is generally exempt.',
          'Hotels, serviced apartments and similar short-stay accommodation are taxed at 5%.',
        ],
      },
      {
        h: 'What this means for your business',
        subs: [
          {
            h: 'Developers',
            p: ['Developers who make zero-rated first sales can usually recover the VAT on their construction costs. Sales or leases that are exempt limit that recovery, so mixed developments need careful apportionment.'],
          },
          {
            h: 'Landlords',
            p: ['Landlords of commercial property must register for VAT once their rent passes the AED 375,000 threshold. Rent from residential property is generally exempt and does not count towards the threshold.'],
          },
          {
            h: 'Brokers and agents',
            p: ['Commission is taxed at 5%. Real estate brokers and agents involved in buying or selling property for clients must also register on goAML and report suspicious transactions.'],
          },
        ],
      },
      {
        h: 'Corporate Tax for property businesses',
        p: [
          'Companies that develop, sell or lease property are subject to Corporate Tax like any other business. Individuals who earn rental income from property they own in their own name are generally not subject to Corporate Tax on that income, as it is treated as personal investment income.',
          'We help you decide how your property should be held, keep your records ready for your Corporate Tax return, and file on time.',
        ],
      },
    ],
    faqs: [
      ['Is VAT charged on residential rent?', 'Residential leases are generally exempt from VAT, so no VAT is charged. The exception is short-stay accommodation such as hotels and serviced apartments, which is taxed at 5%.'],
      ['Can I get back the VAT on a new home I built?', 'UAE nationals who build a new home for themselves can apply to the FTA to refund the VAT paid on construction costs, under the new residences refund scheme.'],
      ['Do I charge VAT when I sell my office?', 'Yes. The sale of commercial property is taxed at 5%, and the seller must be VAT-registered if their taxable sales pass the registration threshold.'],
      ['What is the 3-year rule?', 'The first sale or lease of a new residential building can be zero-rated if it happens within 3 years of the building being completed. After that, supplies are generally exempt.'],
    ],
    services: ['VAT Registration', 'VAT Return Filing', 'VAT Refund', 'goAML Registration', 'CT Registration', 'Bookkeeping'],
  },
  {
    id: 'free-zone', name: 'Free zone companies', desc: 'Qualifying income and 0% Corporate Tax', url: chat('Free zone'),
    img: '/assets/img/ind-free-zone.jpg',
    h1: 'Corporate Tax and VAT for free zone companies',
    intro: 'Free zone companies can benefit from a 0% Corporate Tax rate, but only if they meet strict conditions. We help you qualify, stay qualified and file correctly.',
    blocks: [
      {
        h: 'The 0% Corporate Tax rate',
        p: [
          'A free zone company that meets the conditions is a Qualifying Free Zone Person. It pays 0% Corporate Tax on its qualifying income, and 9% on any other taxable income.',
        ],
        list: [
          'You must have adequate substance in the free zone: real offices, staff and spending for the activities you carry out.',
          'You must earn qualifying income, such as income from qualifying activities or from other free zone businesses.',
          'Non-qualifying income must stay within the de minimis limit: 5% of total revenue or AED 5 million, whichever is lower.',
          'You must prepare audited financial statements and follow the transfer pricing rules.',
          'You must not have chosen to be taxed under the standard Corporate Tax rules.',
        ],
      },
      {
        h: 'What happens if you do not qualify',
        p: [
          'If a free zone company fails any of the conditions, it loses its qualifying status. It is then taxed at the standard rates for that tax period and the following four tax periods.',
          'That is why we review your income, substance and records before the year ends, not after. We flag problems early, while there is still time to fix them.',
        ],
      },
      {
        h: 'Filing and VAT for free zone companies',
        subs: [
          {
            h: 'Corporate Tax registration and returns',
            p: ['Every free zone company must register for Corporate Tax and file a return each year, even if it pays 0%. The return is due within 9 months of the end of your financial year.'],
          },
          {
            h: 'VAT',
            p: ['Free zone companies follow the same VAT rules as mainland companies. Some free zones are designated zones, where the movement of goods between zones can be outside the scope of VAT. Services supplied in a designated zone are still taxed in the normal way.'],
          },
        ],
      },
    ],
    faqs: [
      ['Is every free zone company tax-free?', 'No. Only a Qualifying Free Zone Person pays 0%, and only on qualifying income. Any other taxable income is taxed at 9%.'],
      ['Do I still need to file a return at 0%?', 'Yes. You must register for Corporate Tax, keep audited financial statements and file a return every year.'],
      ['Can my free zone company sell to mainland customers?', 'Yes, but income from mainland customers is often non-qualifying income. If it passes the de minimis limit, you can lose your 0% status, so it needs to be monitored.'],
      ['Is a free zone company exempt from VAT?', 'No. VAT applies to free zone companies in the same way as mainland companies, with special rules for goods in designated zones.'],
    ],
    services: ['CT Registration', 'CT Advisory', 'CT Filing', 'External Audit', 'VAT Registration', 'Business Setup'],
  },
  {
    id: 'ecommerce', name: 'E-commerce', desc: 'Online sales, imports and marketplace VAT', url: chat('E-commerce'),
    img: '/assets/img/ind-ecommerce.jpg',
    h1: 'VAT and Corporate Tax for e-commerce',
    intro: 'Online sellers grow fast and can pass the VAT threshold sooner than expected. We register you on time and keep your online sales, imports and returns compliant.',
    blocks: [
      {
        h: 'Tax rules for online sellers',
        p: [
          'Selling online follows the same VAT rules as selling in a shop. What makes e-commerce different is the speed of growth, the number of small orders and the mix of platforms, couriers and payment providers involved.',
        ],
        list: [
          'The AED 375,000 VAT threshold includes all your taxable sales, online and offline.',
          'VAT at 5% applies to online sales to customers in the UAE.',
          'Imported stock carries import VAT and customs duty, and you need a customs code.',
          'Sales shipped outside the UAE can be zero-rated if you keep proof of export.',
          'Marketplace fees and payment-gateway charges need to be recorded correctly for VAT.',
        ],
      },
      {
        h: 'Where online sellers often go wrong',
        subs: [
          {
            h: 'Registering late',
            p: ['You must apply for VAT registration within 30 days of passing the threshold. Many online sellers only notice months later, and the FTA charges a penalty for late registration.'],
          },
          {
            h: 'Using payout figures instead of sales',
            p: ['Marketplaces pay you after taking their fees and refunds. VAT is due on the full price the customer paid, so your records must start from gross sales, not the amount that reaches your bank.'],
          },
          {
            h: 'Not reconciling returns and refunds',
            p: ['Refunds and returned orders reduce the VAT you owe only when they are properly recorded, usually with a tax credit note.'],
          },
        ],
      },
      {
        h: 'Corporate Tax for online businesses',
        p: [
          'An e-commerce company is subject to Corporate Tax like any other business. If you trade as an individual and your business turnover passes AED 1 million in a year, you must register for Corporate Tax as well.',
          'Clean bookkeeping across your platforms, bank accounts and payment providers makes both your VAT returns and your Corporate Tax return much simpler.',
        ],
      },
    ],
    faqs: [
      ['Do I need to register for VAT if I sell only online?', 'Yes, if your taxable sales in the last 12 months passed AED 375,000, or you expect them to pass it in the next 30 days. You can register voluntarily from AED 187,500.'],
      ['Is VAT due on sales to customers abroad?', 'Goods shipped to customers outside the UAE can be zero-rated, as long as you keep evidence that the goods left the country.'],
      ['Do marketplace fees include VAT?', 'Fees charged by a UAE marketplace usually include 5% VAT, which you can recover if you are VAT-registered and hold a valid tax invoice.'],
      ['I sell from home as an individual. Does Corporate Tax apply to me?', 'Individuals must register for Corporate Tax when their business turnover passes AED 1 million in a calendar year.'],
    ],
    services: ['VAT Registration', 'VAT Return Filing', 'Custom Registration', 'Bookkeeping', 'CT Filing'],
  },
  {
    id: 'construction', name: 'Construction & contracting', desc: 'VAT on progress billing and retentions', url: chat('Construction and contracting'),
    img: '/assets/img/ind-construction.jpg',
    h1: 'VAT and Corporate Tax for construction',
    intro: 'Long contracts, stage payments and retentions make VAT and Corporate Tax timing tricky for contractors. We make sure each payment is taxed at the right time.',
    blocks: [
      {
        h: 'Tax rules for contractors',
        p: [
          'Construction contracts often run for months or years and are paid in stages. Each payment application, variation and retention release has its own VAT timing, and the figures must agree with your project accounts.',
        ],
        list: [
          'VAT on stage payments is due on the earliest of the invoice date, the payment date or the due date in the contract.',
          'Retentions are taxed when they are invoiced or paid, not when the work is done.',
          'Sub-contractor invoices must be valid tax invoices for you to recover the VAT.',
          'Work on new residential buildings can affect the developer\'s zero-rating, so contracts need care.',
          'Revenue on long-term contracts affects your Corporate Tax return.',
        ],
      },
      {
        h: 'Common issues on construction projects',
        subs: [
          {
            h: 'VAT accounted for at the wrong time',
            p: ['Declaring VAT when the certificate is approved instead of when it is invoiced or paid leads to errors that build up across many returns. We match your billing process to the VAT rules.'],
          },
          {
            h: 'Input VAT on sub-contractors and suppliers',
            p: ['Recovering VAT on invoices that are not valid tax invoices, or that are addressed to the wrong entity, is one of the most common findings in an FTA audit.'],
          },
          {
            h: 'Joint ventures and project companies',
            p: ['Joint ventures need clear agreements on who invoices whom and who registers for VAT. We help you set this up before the project starts.'],
          },
        ],
      },
      {
        h: 'Corporate Tax and project accounting',
        p: [
          'For long-term contracts, revenue and costs are usually recognised over the life of the contract, based on how much of the work is complete. Your Corporate Tax return follows your accounts, so accurate project accounting is essential.',
          'Our accountants keep your VAT figures and your financial statements consistent, so both returns tell the same story.',
        ],
      },
    ],
    faqs: [
      ['When do I pay VAT on a retention?', 'VAT on a retention is due when you issue the tax invoice for it or receive the payment, whichever happens first, as long as the contract does not set an earlier due date.'],
      ['Is construction of a new villa zero-rated?', 'The construction services themselves are generally taxed at 5%. It is the first sale of the finished residential building by the developer that can be zero-rated.'],
      ['Can I recover VAT on equipment I hire?', 'Yes. VAT on equipment, materials and services used for your taxable contracts can be recovered if you hold valid tax invoices.'],
      ['How are long-term contracts taxed for Corporate Tax?', 'Profit is usually recognised over the contract based on the stage of completion, in line with your accounts. We make sure your accounts and your tax return follow the same method.'],
    ],
    services: ['VAT Registration', 'VAT Return Filing', 'VAT Audit', 'Bookkeeping', 'CT Filing', 'Internal Audit'],
  },
  {
    id: 'healthcare', name: 'Healthcare', desc: 'Zero-rated services and VAT recovery', url: chat('Healthcare'),
    img: '/assets/img/ind-healthcare.jpg',
    h1: 'VAT and Corporate Tax for healthcare',
    intro: 'Healthcare providers often make both zero-rated and standard-rated supplies. We help clinics, pharmacies and suppliers apply the right rate and recover VAT correctly.',
    blocks: [
      {
        h: 'How VAT applies to healthcare',
        p: [
          'Many healthcare services in the UAE are zero-rated, which means no VAT is charged to the patient, but the provider can still recover VAT on its costs. Other services are taxed at the standard 5% rate.',
        ],
        list: [
          'Preventive and basic healthcare services can be zero-rated.',
          'Certain medicines and medical equipment listed by the government are zero-rated.',
          'Services outside basic healthcare, such as cosmetic treatments, are taxed at 5%.',
          'Goods and services related to zero-rated treatment can also qualify, when they are part of that treatment.',
          'Healthcare businesses are subject to Corporate Tax like any other business.',
        ],
      },
      {
        h: 'What this means for your business',
        subs: [
          {
            h: 'Clinics and hospitals',
            p: ['Most clinics make both zero-rated and standard-rated supplies. Each service must be classified correctly on the invoice, and your VAT return must show each rate separately.'],
          },
          {
            h: 'Pharmacies',
            p: ['Listed medicines are zero-rated, while cosmetics, supplements and other retail products are usually taxed at 5%. Your POS system must apply the right rate to each item.'],
          },
          {
            h: 'Suppliers of medical equipment',
            p: ['Equipment on the government list can be zero-rated. Other equipment and consumables are taxed at 5%, so your product list needs to be checked carefully.'],
          },
        ],
      },
      {
        h: 'VAT recovery and refunds',
        p: [
          'Because many of their sales are zero-rated, healthcare businesses often pay more VAT on their costs than they charge. This can result in a VAT refund, which the FTA checks closely before paying.',
          'We prepare your refund claims with the supporting documents the FTA expects, so they are processed without delay.',
        ],
      },
    ],
    faqs: [
      ['Are all medical services zero-rated?', 'No. Preventive and basic healthcare services can be zero-rated. Services that are not medically necessary, such as most cosmetic treatments, are taxed at 5%.'],
      ['Can a clinic recover VAT on its costs?', 'Yes. Zero-rated supplies are taxable supplies, so VAT on costs related to them can be recovered, along with VAT on costs related to standard-rated services.'],
      ['Are all medicines zero-rated?', 'Only medicines and medical equipment on the lists issued by the government are zero-rated. Other products are taxed at 5%.'],
      ['Do I need to register for VAT if most of my services are zero-rated?', 'Zero-rated sales count towards the registration threshold, so most clinics need to register. A business whose sales are all zero-rated can apply for an exception from registration.'],
    ],
    services: ['VAT Registration', 'VAT Return Filing', 'VAT Refund', 'VAT Audit', 'Bookkeeping', 'CT Filing'],
  },
  {
    id: 'hospitality', name: 'Hospitality & F&B', desc: 'VAT-inclusive pricing, POS records and returns', url: chat('Hospitality and F&B'),
    img: '/assets/img/ind-hospitality.jpg',
    h1: 'VAT and Corporate Tax for hospitality and F&B',
    intro: 'Restaurants, cafés and hotels make many small sales every day. We make sure your prices, POS records and returns all agree.',
    blocks: [
      {
        h: 'Tax rules for restaurants, cafés and hotels',
        p: [
          'Food and beverage and hospitality businesses make hundreds of small sales every day, often through several channels. VAT has to be correct on every one of them, and the totals must agree with your VAT return.',
        ],
        list: [
          'Prices shown to customers must include VAT.',
          'Your POS system must produce valid tax invoices and records.',
          'Daily sales need to reconcile with your VAT return.',
          'Service charges added to the bill are taxed at 5%. Voluntary tips that go to staff are generally outside the scope of VAT.',
          'Input VAT on supplies, rent and equipment can be recovered with proper invoices.',
        ],
      },
      {
        h: 'Where F&B businesses often go wrong',
        subs: [
          {
            h: 'Delivery app sales',
            p: ['Orders through delivery apps are your sales, and VAT is due on the full price the customer paid. The app\'s commission is a separate cost on which you can usually recover VAT.'],
          },
          {
            h: 'Discounts, vouchers and staff meals',
            p: ['Discounts reduce the VAT you charge, but free meals and some vouchers need special treatment. These are common areas for errors.'],
          },
          {
            h: 'POS and accounting that do not match',
            p: ['If your POS reports and your accounts disagree, the FTA will ask why. We reconcile them every month so the difference never builds up.'],
          },
        ],
      },
      {
        h: 'Corporate Tax and stock control',
        p: [
          'Restaurants and hotels are subject to Corporate Tax like any other business. Food costs, wastage and stock movements all affect your profit, so accurate stock and cost records support your Corporate Tax return.',
          'Regular inventory audits also help you control costs and spot losses early.',
        ],
      },
    ],
    faqs: [
      ['Must my menu prices include VAT?', 'Yes. Prices shown to customers in the UAE must include VAT.'],
      ['Is VAT charged on service charges?', 'Yes. A service charge added to the bill is part of the price and is taxed at 5%. Voluntary tips that customers choose to give to staff are generally outside the scope of VAT.'],
      ['Do I charge VAT on delivery app orders?', 'Yes. VAT is due on the full price the customer paid for the food. You can usually recover the VAT on the app\'s commission.'],
      ['Can I recover VAT on my restaurant fit-out?', 'Yes. VAT on fit-out works, kitchen equipment and furniture used for your taxable sales can be recovered if you hold valid tax invoices.'],
    ],
    services: ['VAT Registration', 'VAT Return Filing', 'Bookkeeping', 'Inventory Audit', 'CT Filing'],
  },
  {
    id: 'professional', name: 'Professional services', desc: 'VAT on services and Corporate Tax planning', url: chat('Professional services'),
    img: '/assets/img/ind-professional.jpg',
    h1: 'VAT and Corporate Tax for professional services',
    intro: 'Consultants, agencies and other service firms face VAT on fees and Corporate Tax on profits. We help you charge the right VAT and plan your Corporate Tax.',
    blocks: [
      {
        h: 'Tax rules for service firms',
        p: [
          'Consultancies, agencies, law firms, IT companies and freelancers mostly sell their time and expertise. The main VAT question is where the client is, and the main Corporate Tax question is how the business is set up.',
        ],
        list: [
          'Services to UAE clients are taxed at 5%.',
          'Services to clients outside the UAE can be zero-rated if the conditions are met.',
          'Individuals doing business with turnover above AED 1 million must register for Corporate Tax.',
          'Small Business Relief may apply if your revenue is AED 3 million or less, for tax periods ending on or before 31 December 2026.',
          'Accounting and audit firms, and legal consultants, must register on goAML.',
        ],
      },
      {
        h: 'Common questions from service firms',
        subs: [
          {
            h: 'Zero-rating services to overseas clients',
            p: ['A service can be zero-rated when the client is not in the UAE and the service is not received or used in the UAE. Each contract needs to be checked, and you should keep evidence of where your client is based.'],
          },
          {
            h: 'Expenses recharged to clients',
            p: ['Costs you recharge to a client, such as travel or software, are usually part of your fee and are taxed at the same rate. Only true disbursements paid on the client\'s behalf can be left out.'],
          },
          {
            h: 'Freelancers and sole establishments',
            p: ['If you work in your own name, you may need to register for both VAT and Corporate Tax. We check your turnover and register you for the right taxes.'],
          },
        ],
      },
      {
        h: 'Planning your Corporate Tax',
        p: [
          'Corporate Tax is charged at 9% on taxable profit above AED 375,000. The way you pay partners, charge related companies and record expenses all affects your tax bill.',
          'We help you plan ahead, use the reliefs you are entitled to, and file an accurate return within 9 months of your year end.',
        ],
      },
    ],
    faqs: [
      ['Do I charge VAT to a client outside the UAE?', 'Often not. Services to a client based outside the UAE can be zero-rated if the service is not used or enjoyed in the UAE. We review each type of contract with you.'],
      ['I am a freelancer. Do I need to register for Corporate Tax?', 'Individuals must register for Corporate Tax when their business turnover passes AED 1 million in a calendar year. VAT registration has its own threshold of AED 375,000.'],
      ['What is Small Business Relief?', 'It lets eligible businesses with revenue of AED 3 million or less be treated as having no taxable income. It applies to tax periods ending on or before 31 December 2026, and you must still file a return.'],
      ['Why do accounting and legal firms need goAML?', 'They are designated non-financial businesses and professions under the UAE anti-money laundering rules, so they must register on goAML and report suspicious transactions.'],
    ],
    services: ['VAT Registration', 'VAT Return Filing', 'CT Registration', 'CT Advisory', 'Bookkeeping', 'goAML Registration'],
  },
];
