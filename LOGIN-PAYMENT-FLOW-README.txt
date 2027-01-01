THE STORYTELLER ANSHUMAN — LOGIN / PAYMENT FLOW PROTOTYPE

What changed:
- Public homepage, bookstore and book previews remain accessible without login.
- Buy and Rent actions route visitors to login first.
- Direct access to details.html and payment.html is guarded by a temporary browser-session prototype flag.
- After the prototype sign-in form is submitted, the reader returns to the selected book/access URL.
- Payment page explicitly disables payment. No live Razorpay checkout can be started from this prototype.
- Payment status copy explains that a book belongs in My Books only after backend payment verification and access activation.

IMPORTANT LIMITATIONS:
- The sign-in is only a navigation demo. It does not authenticate a real account.
- Browser sessionStorage is not security. A user can bypass client-side checks.
- No account is created, no email is verified, no payment is processed, and no book is unlocked by this frontend package.
- Production must enforce login on Cloudflare Worker endpoints, verify Razorpay payment server-side, then create a user-book access record only after verified payment. My Books must read access records from the backend, not localStorage.
- Do not deploy this prototype as a production security feature. Existing live Worker and database have not been changed.

To test: open index.html or books.html; click Buy/Rent; sign in with any valid-format email and a password (prototype only); you should return to the selected details page and reach the payment preview. The payment button remains disabled intentionally.
