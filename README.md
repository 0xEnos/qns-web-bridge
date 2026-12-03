# QNS Web Sites for Brave
Load the unpacked `extension/` folder in brave://extensions with developer mode enabled.
Open a full address such as `https://example.q/` or use the popup. The address bar changes
to the site's public HTTPS QStorage URL. Visitors need no wallet, local service, paid VM,
or changes to DNS or certificates.

## Publish a website
1. Host the website at the root of a public QStorage website bucket and verify that its HTTPS address serves your site.
2. To run the signing page on an HTTPS origin you control, upload `publisher/index.html`, `publisher/publish.js` and `extension/qweb.js` together in one directory. Open the page with the wallet owning your QNS name.
3. Enter the name and website bucket. Sign the displayed wallet message and download the JSON. This is a message signature, not a blockchain transaction.
4. Upload the JSON to the exact public QStorage URL shown on the signing page. The directory bucket is `qweb-<lowercase owner wallet including 0x>` and the object key is the full name plus `.json`. You need write access to that bucket. Use a QStorage HTTPS endpoint that serves the object directly.
5. Test in another Brave profile with only the extension. Renew before the 90-day expiry. After an ownership transfer the new owner publishes a fresh record in their own bucket.

This is an extension-specific convention. It trusts the official HTTPS QNS resolver at
names.quilibrium.com to identify the current authority of the bare name. Only top-level
names with a 20-byte Ethereum authority key are supported. A registered name by itself
does not identify a website. Anyone controlling the matching directory bucket can withhold
a record or replay a previously signed, still-valid record but cannot sign a new route
for someone else's wallet. If another party has reserved your directory bucket, publication
using this convention is unavailable. Visitors use public QNS and QStorage HTTPS services.

The original packaged shortcut for obscura.q still opens 0xenos.qstorage.quilibrium.com.
That legacy shortcut takes precedence and does not exercise the signed lookup.

Legacy v3 QStorage signatures can also be uploaded as `<name>.q.json` at the root of the website bucket matching the name. When the owner directory is unavailable, the extension verifies this record against the current QNS owner and accepts it for 90 days from signing.

## Verification
Run `node tests/test_extension_routes.js` for route and signature checks.
Run `python3 tests/extension_only_acceptance.py` with Brave and aiohttp installed for the
legacy live website smoke test. A real end-to-end signed publication also requires a
current owner's signature and public QStorage record.

Signature verification uses ethers 6.15.0, bundled locally under extension/vendor with its license.
