# Federation API Registry

This document serves as a central registry for tracking and managing external API connections to various sports federations.

## Overview
The "Solidarity Framework" synchronizes data with federations to provide:
- Up-to-date match/tournament calendars.
- Official rankings and club data.
- Automated affiliation verification.

## Registered Federations

| Federation | Endpoint URL | Auth Type | Sync Frequency | Status |
| :--- | :--- | :--- | :--- | :--- |
| **Volley France (FFVB)** | `https://api.ffvb.org/v1` | API Key (Header) | Daily | 🔄 Planned |
| **Musique Paris (FEMP)** | `https://api.musique.paris/v3` | OAuth2 | Weekly | 🔄 Planned |
| **Foot Amateur** | `https://api.fff.fr/amateur` | Bearer Token | Daily | 🔄 Planned |

## Technical Implementation Details
- **Sync Engine**: Handled by Edge Functions in Supabase.
- **Data Mapping**: Standardized into the `Match` and `Association` types defined in `types.ts`.
- **Error Handling**: Notifications sent to the Pillar 1 Admin Console if a sync fails.

---
> [!NOTE]
> This registry should be updated whenever a new partnership is established or an API endpoint changes.
