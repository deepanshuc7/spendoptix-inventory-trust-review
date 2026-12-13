# SpendOptix inventory trust review

**Approach:** Treat each value as a claim until its source, date, and definition are known. The cleaned CSV standardizes labels but preserves source values and marks unknowns; it does not merge rows or add potentially overlapping reach.

## 1. Data issues and top five risks

1. **Reach is undefined and undated (critical).** No period, geography, audience unit, source, deduplication method, or confidence interval. JioHotstarâ€™s 330M OTT and 130.4M CTV may overlap; do not sum them.
2. **Property and supply chain are unverified (critical).** Publisher names are not domain/app bundle IDs. Seller IDs, deal IDs, direct/reseller status, `schain`, and placement are absent, so authenticity and activation eligibility cannot be established.
3. **Some labels conflict with the apparent product (high).** `whatsapp.com` is Web/Display without sellability evidence; Way2News is a short-news app labelled video/OTT; Roblox is an app labelled Display; Netflix CTV needs country and ad-tier eligibility.
4. **Taxonomy may fragment or double count (high).** JioHotstar splits Mobile OTT/CTV; NDTV uses `ndtv.com`, `ndtv.in`, and `NDTV`; Dainik Bhaskar web/app and Way2News variants may overlap or differ in format.
5. **Targeting and price are incomplete (high).** Language values mix lists, â€œMultilingual,â€ and a `+` artifact; Zee News is Punjabi-only. Most rows lack audience and region. Floors lack deal/format, date, and gross/net basis.

**TV9 Hindi audience split (18M stated reach):** gender totals 100%, age totals 100%, income totals **101%** (rounding or source error). All lack date, sample/base, method, geography, and observed-versus-modeled status. The split is specific to TV9 Hindi. Household income needs a time period and definition. See `data/audience_split_review.csv`.

**Cleaned file:** `data/cleaned_inventory.csv`. I normalized publisher/device/environment labels and language delimiters, retained stated reach/floors, and added missing-field and review flags. Uncertain values are not â€œcorrectedâ€; normalization is not verification.

## 2. Three public-source checks

- **JioHotstar (rows 1â€“2):** Its [media kit](https://tma-live.s3.ap-south-1.amazonaws.com/media/jiohotstar-advertising/media-kit-JioHotstarDeck.pdf#page=45) offers direct and programmatic deals and names DV360, The Trade Desk, Xandr, Yahoo DSP, Magnite, PubMatic, and Google Ad Manager. This proves a programmatic route exists, not these rows, reach figures, device overlap, or seller IDs. Request bundle/CTV app, placement, current authorization, and dated reach methodology.
- **Netflix (row 5):** Netflix confirms programmatic partners including DV360, The Trade Desk, Yahoo DSP, and Microsoft in its [announcement](https://about.netflix.com/en/news/netflix-expands-programmatic-availability-with-yahoo-dsp); its listed ad-supported countries exclude India. â€œNetflix / CTV / Hindi, English / 30Mâ€ is therefore unvalidated for an India buy. Require country/ad-tier and deal evidence.
- **NDTV (rows 9â€“11):** NDTVâ€™s [cookie policy](https://www.ndtv.com/convergence/ndtv/new/cookies-policy.aspx) describes programmatic auctions. A [public crawl of sports.ndtv.com ads.txt](https://pubdelta.com/site/sports.ndtv.com) shows declared sellers, including NDTV Publisher entries. This supports activity on a related web property, not every listed domain or the app. Verify live files, app bundle, seller seat, and reach overlap.

`ads.txt`/`app-ads.txt` list authorized sellers; `sellers.json` identifies sellers. Neither proves a specific deal or estimate. See [Googleâ€™s explanation](https://support.google.com/admanager/answer/7441288?hl=en-US).

## 3. Planner flow: Hindi news, mobile, Uttar Pradesh, women 25â€“34, floor <â‚¹100

Hard-filter for news, mobile web/app, Hindi, UP availability, measurable women 25â€“34 reach, and a current INR floor below â‚¹100. Sort by verification/measurement confidence, then eligible unique reach, then floor. Show publisher/property and bundle/domain, format, language and UP evidence, women 25â€“34 reach with date/base/method, floor/deal type, freshness, seller path/`schain`, and modeled-data warnings. Explain each match and allow sorting by reach, floor, or confidence.

The console needs a canonical property catalog; domains and app bundle IDs; category/language and geo evidence; dated audience breakdowns with base, method, confidence, and overlap rules; deal/floor metadata; seller authorization and `schain` checks; and field-level lineage/freshness. Missing women 25â€“34 or UP data should be **unknown** and excluded from hard matching. This sample has no defensible match because regional and row-level audience data are missing.

