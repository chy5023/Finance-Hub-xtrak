import { getUncachableStripeClient } from '../server/stripeClient';

async function seedProducts() {
  const stripe = await getUncachableStripeClient();

  const monthlySearch = await stripe.products.search({ query: "name:'ExpenseTrack Monthly'" });
  if (monthlySearch.data.length > 0) {
    const p = monthlySearch.data[0];
    const prices = await stripe.prices.list({ product: p.id, active: true });
    console.log(`Monthly already exists: ${p.id}`);
    for (const pr of prices.data) {
      console.log(`  Price: ${pr.id} - ${pr.unit_amount! / 100} ${pr.currency.toUpperCase()} / ${pr.recurring?.interval}`);
    }
  } else {
    console.log('Creating ExpenseTrack Monthly product...');
    const monthlyProduct = await stripe.products.create({
      name: 'ExpenseTrack Monthly',
      description: 'Monthly subscription to ExpenseTrack - Smart Expense Tracking',
      metadata: { plan: 'monthly', app: 'expensetrack' },
    });
    const monthlyPrice = await stripe.prices.create({
      product: monthlyProduct.id,
      unit_amount: 299,
      currency: 'chf',
      recurring: { interval: 'month', trial_period_days: 7 },
    });
    console.log(`Created Monthly: ${monthlyProduct.id}, Price: ${monthlyPrice.id}`);
  }

  const yearlySearch = await stripe.products.search({ query: "name:'ExpenseTrack Yearly'" });
  if (yearlySearch.data.length > 0) {
    const p = yearlySearch.data[0];
    const prices = await stripe.prices.list({ product: p.id, active: true });
    console.log(`Yearly already exists: ${p.id}`);
    for (const pr of prices.data) {
      console.log(`  Price: ${pr.id} - ${pr.unit_amount! / 100} ${pr.currency.toUpperCase()} / ${pr.recurring?.interval}`);
    }
  } else {
    console.log('Creating ExpenseTrack Yearly product...');
    const yearlyProduct = await stripe.products.create({
      name: 'ExpenseTrack Yearly',
      description: 'Yearly subscription to ExpenseTrack - Smart Expense Tracking (save 30%)',
      metadata: { plan: 'yearly', app: 'expensetrack' },
    });
    const yearlyPrice = await stripe.prices.create({
      product: yearlyProduct.id,
      unit_amount: 2499,
      currency: 'chf',
      recurring: { interval: 'year', trial_period_days: 7 },
    });
    console.log(`Created Yearly: ${yearlyProduct.id}, Price: ${yearlyPrice.id}`);
  }

  console.log('Seed complete!');
}

seedProducts().catch(console.error);
