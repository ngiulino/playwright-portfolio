# Known issues

## Defects in automationexercise.com

Observed on 2026-12-30.

### CART-1: quantities below 1 are accepted

**Steps**

1. Open `/product_details/1`.
2. Set Quantity to `-1` (or `0`) and click "Add to cart".
3. Open `/view_cart`.

**Expected:** the cart holds no line with a quantity below 1 and no negative total.

**Actual:** the site confirms the product was added. The cart shows quantity `-1` with total
`Rs. -500` (for `0`: quantity `0`, total `Rs. 0`), and "Proceed To Checkout" stays available. The field
declares `min="1"`, but the button sends the value through JavaScript, which skips that check.

**Test:** `features/cart.feature`, "An invalid quantity never reaches the cart", marked as an expected
failure on its last assertion only, on all four UI projects. A 503 still fails the test. When the site
is fixed, the test "passes unexpectedly" and fails the run: remove the marker then.

### CART-2: empty or decimal quantity causes a server error

**Steps**

1. Open `/product_details/1`.
2. Clear the Quantity field (or type `1.5`) and click "Add to cart".

**Expected:** the value is rejected with a message to the user.

**Actual:** `GET /add_to_cart/1` answers HTTP 500. The page shows no message and nothing is added.

**Test:** none. Observed by hand on Chromium only.

## Test environment limits

### Anti-bot waiting page on API calls

On 2026-12-30, Playwright's request context often received a page titled "One moment, please..." with
HTTP 200 instead of JSON. It did not appear in the runs made early on 2026-12-31, then it did (see below).

**Cause (strongly indicated, not confirmed):** Imunify360 on the origin server. The 30 blocked responses
kept from the CI run of commit `3535e08` all have the title, the `wsidchk` parameter and the challenge path
that a third-party detector
([maigret](https://github.com/soxoj/maigret/pull/3459)) lists for Imunify360 WebShield. No response names
the product, and the site operator has not confirmed it. None carries `cf-mitigated`, so it is not a
Cloudflare challenge page; `server: cloudflare` shows the CDN in front of the site.

**Effect:** API tests report `[API BLOCKED]` and fail. UI tests create their accounts through the signup
form. The protection is not bypassed.

The API tests run in their own CI job (`api`), apart from the UI (`test`) and the offline classifier
tests (`unit`). On GitHub Actions, the run of commit `ce61492` passed `api` 9/9 and the run of `3535e08`
a few minutes later was blocked on all 9 tests, retries included. Why one runner is blocked and another
is not is unknown.
