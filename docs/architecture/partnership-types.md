# Partnership Types Reference

This document defines all available partnership types for post creation, including their color codes for UI consistency across the platform.

## Overview

Partnership types are used to categorize collaboration posts and provide visual consistency through color-coded tags. Each type has a specific color that should be used consistently across all UI components including:
- Post cards (banner background)
- Partnership type selector
- Filter components
- Detail views

## Partnership Type Definitions

### Ecosystem Categories

#### Ecosystem Seeker
- **Type:** `ecosystem_seeker`
- **Display Name:** "Ecosystem Seeker"  
- **Color Code:** `#4ADE80`
- **Description:** Looking for partners to join or expand an ecosystem

#### Ecosystem Provider
- **Type:** `ecosystem_provider`
- **Display Name:** "Ecosystem Provider"
- **Color Code:** `#166534`
- **Description:** Offering ecosystem services or partnerships

### Infrastructure Categories

#### Infrastructure Seeker
- **Type:** `infrastructure_seeker`
- **Display Name:** "Infrastructure Seeker"
- **Color Code:** `#60A5FA`
- **Description:** Looking for infrastructure support or services

#### Infrastructure Provider
- **Type:** `infrastructure_provider`
- **Display Name:** "Infrastructure Provider"
- **Color Code:** `#1E3A8A`
- **Description:** Offering infrastructure services or support

### Security Categories

#### Security Seeker
- **Type:** `security_seeker`
- **Display Name:** "Security Seeker"
- **Color Code:** `#FBBF24`
- **Description:** Looking for security audits, services, or partnerships

#### Security Provider
- **Type:** `security_provider`
- **Display Name:** "Security Provider"
- **Color Code:** `#92400E`
- **Description:** Offering security services or audit capabilities

### Funding Categories

#### Funding Seeker
- **Type:** `funding_seeker`
- **Display Name:** "Funding Seeker"
- **Color Code:** `#2DD4BF`
- **Description:** Looking for investment or financial support

#### Funding Provider
- **Type:** `funding_provider`
- **Display Name:** "Funding Provider"
- **Color Code:** `#0D9488`
- **Description:** Offering investment or funding opportunities

### Launchpad Categories

#### Launchpad Seeker
- **Type:** `launchpad_seeker`
- **Display Name:** "Launchpad Seeker"
- **Color Code:** `#C084FC`
- **Description:** Looking for launch support or platform access

#### Launchpad Provider
- **Type:** `launchpad_provider`
- **Display Name:** "Launchpad Provider"
- **Color Code:** `#7E22CE`
- **Description:** Offering launchpad services or platform access

### Event Categories

#### AMA - Host
- **Type:** `ama_host`
- **Display Name:** "AMA - Host"
- **Color Code:** `#3B82F6`
- **Description:** Hosting Ask Me Anything sessions

#### AMA - Guest
- **Type:** `ama_guest`
- **Display Name:** "AMA - Guest"
- **Color Code:** `#93C5FD`
- **Description:** Available as AMA guest speaker

#### Game Night
- **Type:** `game_night`
- **Display Name:** "Game Night"
- **Color Code:** `#F97316`
- **Description:** Organizing or participating in gaming events

### Marketing Categories

#### Cross Promotion
- **Type:** `cross_promotion`
- **Display Name:** "Cross Promotion"
- **Color Code:** `#EC4899`
- **Description:** Looking for mutual promotional partnerships

#### Giveaway
- **Type:** `giveaway`
- **Display Name:** "Giveaway"
- **Color Code:** `#EAB308`
- **Description:** Organizing or participating in giveaway campaigns

#### Airdrop
- **Type:** `airdrop`
- **Display Name:** "Airdrop"
- **Color Code:** `#EAB308`
- **Description:** Coordinating airdrop campaigns or distributions

## Implementation Guidelines

### Color Usage
- Use exact hex values as specified
- Ensure sufficient contrast for text readability
- Apply consistently across all components
- Consider accessibility for color-blind users

### Data Storage
- Store partnership type as string value using the `Type` field (e.g., `ecosystem_seeker`)
- Display using the `Display Name` field for user-facing text
- Use `Color Code` for all visual styling

### UI Components
- Partnership type selector should display all options with color swatches
- Post cards should use color for banner backgrounds
- Filter components should maintain color consistency
- Ensure hover and active states use appropriate color variations

## Validation Rules
- Only values from this list are allowed for `partnership_type` field
- Frontend validation should check against this enum
- Backend validation should validate against this list
- Color codes should be validated as proper hex values

---

*This document should be updated whenever new partnership types are added or existing types are modified. All changes should be communicated to the development team to ensure UI consistency.*