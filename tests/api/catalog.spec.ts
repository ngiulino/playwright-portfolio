import { expect, test } from '../../api/fixtures';

const text = expect.stringMatching(/\S/);
const product = {
  id: expect.any(Number),
  name: text,
  price: expect.stringMatching(/^Rs\. \d+$/),
  brand: text,
  category: { category: text, usertype: { usertype: text } },
};
const notSupported = { responseCode: 405, message: 'This request method is not supported.' };

interface Product {
  id: number;
  name: string;
  category: { category: string };
}

function expectProducts(products: Product[]): void {
  expect(products.length).toBeGreaterThan(0);
  for (const item of products) expect(item).toEqual(product);
  expect(new Set(products.map((item) => item.id)).size).toBe(products.length);
}

test('lists all products', async ({ api }) => {
  const body = await api('GET', '/api/productsList');
  expect(body).toEqual({ responseCode: 200, products: expect.any(Array) });
  expectProducts(body.products as Product[]);
});

test('rejects POST on the product list', async ({ api }) => {
  expect(await api('POST', '/api/productsList')).toEqual(notSupported);
});

test('lists all brands', async ({ api }) => {
  const body = await api('GET', '/api/brandsList');
  expect(body).toEqual({ responseCode: 200, brands: expect.any(Array) });
  const brands = body.brands as unknown[];
  expect(brands.length).toBeGreaterThan(0);
  for (const brand of brands) expect(brand).toEqual({ id: expect.any(Number), brand: text });
});

test('search returns only matching products', async ({ api }) => {
  const body = await api('POST', '/api/searchProduct', { search_product: 'top' });
  expect(body).toEqual({ responseCode: 200, products: expect.any(Array) });
  const products = body.products as Product[];
  expectProducts(products);
  for (const item of products) expect(`${item.name} ${item.category.category}`).toMatch(/top/i);
});

test('search without a term is a bad request', async ({ api }) => {
  expect(await api('POST', '/api/searchProduct')).toEqual({
    responseCode: 400,
    message: 'Bad request, search_product parameter is missing in POST request.',
  });
});
