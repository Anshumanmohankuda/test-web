THE STORYTELLER ANSHUMAN — PUBLIC WEBSITE + READER LOGIN INTEGRATION

INSTALLATION
1. Extract this ZIP.
2. Copy ALL files and the preview-assets folder into your existing Website folder.
3. Allow Windows to replace matching files when asked.
4. Do not upload these files into the Cloudflare Worker editor. These are website files for GitHub Pages.

PUBLIC ACCESS
- index.html is the public homepage.
- books.html and preview.html are public.
- Login is requested only when a visitor enters the book details/checkout flow.
- details.html and payment.html check the reader login session.
- The payment page still uses the existing payment Worker URL and Razorpay flow from the supplied payment file.

READER ACCOUNT API
The account pages call:
https://storyteller-login-intrface.thestorytelleranshuman.workers.dev/

IMPORTANT TESTING NOTES
- This package connects the frontend to the Reader Accounts Worker already configured in the project.
- Test registration and email verification before inviting readers.
- The account gate is a frontend navigation gate. Before public production launch, the payment Worker must also validate the reader session server-side and bind the verified payment to the reader account. Do not treat the frontend gate alone as payment authorization.
- The supplied preview HTML refers to sample page images page-3.jpg through page-6.jpg that were not included in the uploaded files. This package includes the three cover images so cover previews work; add the missing sample-page images later if you want those extra pages.
- Existing payment status page is preserved as supplied.
