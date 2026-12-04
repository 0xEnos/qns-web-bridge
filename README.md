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
1. Host your site at the root of a public HTTPS origin, on QStorage or a VPS. Use the final hostname with a valid HTTPS certificate.
2. In the extension, open **Associate a .q with a website**, enter your QNS name and the bucket name or full HTTPS address, then choose **Download signing page**.
3. Upload the generated HTML to your website and open it in the browser where your QNS owner wallet is available. Choose **Sign and download record**.
4. Upload the downloaded JSON to the exact URL shown on the signing page. If the destination bucket has the same label as the `.q` name (for example, `obscura.q` → bucket `obscura`), the JSON goes into that same bucket beside the website files. No second bucket is needed. For other destinations, the JSON goes in the public `qweb-<owner wallet>` directory bucket shown by the signer.
5. Open the name in another browser with the extension installed to verify publication. Renew the association before its 90-day expiry.

This is an extension-specific convention. It trusts the official HTTPS QNS resolver at
names.quilibrium.com to identify the current authority of the bare name. Only top-level
names with a 20-byte Ethereum authority key are supported. A registered name by itself
does not identify a website. Anyone controlling the matching directory bucket can withhold
a record or replay a previously signed, still-valid record but cannot sign a new route
for someone else's wallet. If another party has reserved your directory bucket, publication
using this convention is unavailable. Visitors use public QNS and QStorage HTTPS services.

For a same-name QStorage destination, the signer creates a v3 record in the website bucket. The extension verifies its signature against the current QNS owner and accepts it for 90 days from signing. A transfer of the QNS name invalidates the former owner's record.

## Verification
Run `node tests/test_extension_routes.js` for route and signature checks.
Signature verification uses ethers 6.15.0, bundled locally under extension/vendor with its license.
