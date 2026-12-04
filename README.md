# QNS Web Sites for Brave
This experimental build opens a signed .q site from the extension popup in a dedicated
tab. It uses the Chromium debugger to supply the website response while keeping the
.q address. The extension requests permission for HTTPS hosts so it can fetch from
the origin selected by each domain owner. Direct typing in the Brave address bar
is outside the current prototype.

The prototype handles public GET and HEAD requests with relative site resources.
It does not implement authenticated sessions, form submissions or origin redirects.

## Try stonks.q in Brave

1. On GitHub, choose **Code → Download ZIP** and extract it.
2. Open `brave://extensions`, turn on **Developer mode**, then choose **Load unpacked** and select the extracted `extension` folder.
3. Open the extension popup, enter `stonks.q` and click **Open**. Check that the Obscura Exchange page appears and the tab shows `https://stonks.q/`.
4. Brave displays its debugging banner while the QNS tab is active.

## Publish a website
1. Host the website at the root of a public HTTPS origin, on QStorage or a conventional web host. Use the final origin that serves the page directly.
2. To run the signing page on an HTTPS origin you control, upload `publisher/index.html`, `publisher/publish.js` and `extension/qweb.js` together in one directory. Open the page with the wallet owning your QNS name.
3. Enter the .q name and the full HTTPS origin. Sign the displayed wallet message and download the JSON. This is a message signature, not a blockchain transaction.
4. Upload the JSON to the exact public QStorage URL shown on the signing page. The directory bucket is `qweb-<lowercase owner wallet including 0x>` and the object key is the full name plus `.json`. You need write access to that bucket. Use a QStorage HTTPS endpoint that serves the object directly.
5. Test in another Brave profile with only the extension. Renew before the 90-day expiry. After an ownership transfer the new owner publishes a fresh record in their own bucket.

This is an extension-specific convention. It trusts the official HTTPS QNS resolver at
names.quilibrium.com to identify the current authority of the bare name. Only top-level
names with a 20-byte Ethereum authority key are supported. A registered name by itself
does not identify a website. Anyone controlling the matching directory bucket can withhold
a record or replay a previously signed, still-valid record but cannot sign a new route
for someone else's wallet. If another party has reserved your directory bucket, publication
using this convention is unavailable. Visitors use public QNS and QStorage HTTPS services.

Legacy v3 QStorage signatures can also be uploaded as `<name>.q.json` at the root of the website bucket matching the name. When the owner directory is unavailable, the extension verifies this record against the current QNS owner and accepts it for 90 days from signing.

## Verification
Run `node tests/test_extension_routes.js` for route and signature checks.
Signature verification uses ethers 6.15.0, bundled locally under extension/vendor with its license.
