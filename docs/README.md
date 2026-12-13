# Project Documentation

This folder contains the planning and requirement documents for the Kendrapara District Wushu Association website.

## Documents

- Product Requirements Document
- Data Fields Document
- Admin Permissions Document

## Implementation correction

Sponsors & Partnerships use one unified organisation collection: `sponsorsAndPartnerships` in `client/src/data/sampleData.js`. Each organisation is an individual entry in that collection; there are no separate Sponsor and Partner record types or collections. The homepage displays visible entries in one combined strip. This correction supersedes source-document wording that separates the two record types or defines a Sponsor/Partner type field.
