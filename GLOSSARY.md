# weebstats

Turns a person's MyAnimeList anime list into statistics and yearly recaps, and keeps an independent history of that list. It only ever reads from MyAnimeList.

## Language

### The list

**Anime**:
A title in the MyAnimeList catalogue, with the facts that are the same for everyone, such as genres, studios and episode count.
_Avoid_: Show, series, media

**Entry**:
One person's record of one Anime: its status, score, progress and dates.
_Avoid_: List item, record

**List**:
All of one person's Entries as they currently stand on MyAnimeList.
_Avoid_: Library, collection

### History

**Sync**:
A read of the List that the person asks for, which updates their statistics. It never writes anything back to MyAnimeList.
_Avoid_: Import, refresh

**Snapshot**:
An unchangeable copy of the whole List as it stood on MyAnimeList at one moment, taken at a Sync or by the Weekly backup.
_Avoid_: Version

**Weekly backup**:
The automatic weekly read of the List that saves a Snapshot without changing the statistics on screen.
_Avoid_: Scheduled sync

### Time

**Start date** / **Finish date**:
The dates the person entered on MyAnimeList. These are the only evidence of when something was watched.
_Avoid_: Last updated, watched at

**Undated**:
Describes an Entry that lacks the date a statistic needs. It counts in all-time statistics but never in a year.
_Avoid_: Unknown, estimated

### Recaps

**Replay**:
The full-screen story of one calendar year, built from that year's dated Entries.
_Avoid_: Wrapped, recap

**Share card**:
A single image summarising a statistic or a Replay, made to be posted elsewhere.
_Avoid_: Export, graphic

### Comparing

**Comparison**:
One person's List set side by side with one Rival's, to show where their tastes meet and clash. It never names an overall winner.
_Avoid_: Battle, group

**Rival**:
The other person in a Comparison, known only by their public List.
_Avoid_: Friend, account, second profile

**Taste match**:
How often the two people in a Comparison agree on which of two Anime is better, as a percentage. 50% is a coin flip.
_Avoid_: Compatibility, affinity, similarity
