<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->
- Offline: public/sw.js caches pages network-first; signed-in paths redirect to the public /offline page when there's no internet, because the account check needs a connection. Offline-planned trips sync from the dashboard.
- Packing and expenses live in additive JSON columns on each trip and use its existing owner-only policies; tool saves must not overwrite itinerary or notes.
- Generate itinerary PDFs from trip data in the browser, rather than screenshots, so exports stay printable and work offline.
