import { getUncachableStripeClient } from '../server/stripeClient';

interface ProductConfig {
  name: string;
  description: string;
  metadata: Record<string, string>;
  prices: Array<{
    amount: number;
    currency: string;
    interval: 'month' | 'year';
    trialDays: number;
  }>;
}

const products: ProductConfig[] = [
  {
    name: 'ExpenseTrack Monthly',
    description: 'Monthly subscription to ExpenseTrack - Smart Expense Tracking (Single)',
    metadata: { plan: 'monthly', accountType: 'single', app: 'expensetrack' },
    prices: [{ amount: 299, currency: 'chf', interval: 'month', trialDays: 7 }],
  },
  {
    name: 'ExpenseTrack Yearly',
    description: 'Yearly subscription to ExpenseTrack - Smart Expense Tracking (Single, save 30%)',
    metadata: { plan: 'yearly', accountType: 'single', app: 'expensetrack' },
    prices: [{ amount: 2499, currency: 'chf', interval: 'year', trialDays: 7 }],
  },
  {
    name: 'ExpenseTrack Couple Monthly',
    description: 'Monthly subscription to ExpenseTrack - Couple Plan (2 adults)',
    metadata: { plan: 'monthly', accountType: 'couple', app: 'expensetrack' },
    prices: [{ amount: 449, currency: 'chf', interval: 'month', trialDays: 7 }],
  },
  {
    name: 'ExpenseTrack Couple Yearly',
    description: 'Yearly subscription to ExpenseTrack - Couple Plan (2 adults, save 26%)',
    metadata: { plan: 'yearly', accountType: 'couple', app: 'expensetrack' },
    prices: [{ amount: 3999, currency: 'chf', interval: 'year', trialDays: 7 }],
  },
  {
    name: 'ExpenseTrack Family Monthly',
    description: 'Monthly subscription to ExpenseTrack - Family Plan (2 adults + up to 3 children)',
    metadata: { plan: 'monthly', accountType: 'family', app: 'expensetrack' },
    prices: [{ amount: 599, currency: 'chf', interval: 'month', trialDays: 7 }],
  },
  {
    name: 'ExpenseTrack Family Yearly',
    description: 'Yearly subscription to ExpenseTrack - Family Plan (2 adults + up to 3 children, save 30%)',
    metadata: { plan: 'yearly', accountType: 'family', app: 'expensetrack' },
    prices: [{ amount: 4999, currency: 'chf', interval: 'year', trialDays: 7 }],
  },
];

async function seedProducts() {
  const stripe = await getUncachableStripeClient();

  for (const product of products) {
    const search = await stripe.products.search({ query: `name:'${product.name}'` });
    if (search.data.length > 0) {
      const p = search.data[0];
      const prices = await stripe.prices.list({ product: p.id, active: true });
      console.log(`${product.name} already exists: ${p.id}`);
      for (const pr of prices.data) {
        console.log(`  Price: ${pr.id} - ${pr.unit_amount! / 100} ${pr.currency.toUpperCase()} / ${pr.recurring?.interval}`);
      }
    } else {
      console.log(`Creating ${product.name}...`);
      const created = await stripe.products.create({
        name: product.name,
        description: product.description,
        metadata: product.metadata,
      });
      for (const price of product.prices) {
        const createdPrice = await stripe.prices.create({
          product: created.id,
          unit_amount: price.amount,
          currency: price.currency,
          recurring: { interval: price.interval, trial_period_days: price.trialDays },
        });
        console.log(`Created ${product.name}: ${created.id}, Price: ${createdPrice.id}`);
      }
    }
  }

  console.log('Seed complete!');
}

seedProducts().catch(console.error);
