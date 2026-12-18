---
title: How to Choose a Password Manager
metaTitle: 'How to Choose a Password Manager: A Security Checklist'
description: The features that actually matter when choosing a password manager, the trade-offs between types, and red flags to avoid, explained without the hype.
category: Tools & habits
published: 2026-12-30
order: 13
featured: false
relatedTools:
  - /passphrase-generator/
  - /random-password-generator/
references:
  - title: Password managers
    publisher: UK National Cyber Security Centre
    url: https://www.ncsc.gov.uk/collection/top-tips-for-staying-secure-online/password-managers
  - title: Use Strong Passwords
    publisher: Cybersecurity and Infrastructure Security Agency (CISA)
    url: https://www.cisa.gov/secure-our-world/use-strong-passwords
  - title: Password Storage Cheat Sheet
    publisher: OWASP
    url: https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html
  - title: Passkeys
    publisher: FIDO Alliance
    url: https://fidoalliance.org/passkeys/
---

A [password manager](/learn/password-manager-benefits/) is the most practical way to use a strong, unique password for every account. But there are dozens to choose from, and marketing pages all claim "military-grade encryption." This checklist focuses on what actually protects you, so you can compare options yourself.

## First, decide which type fits you

| Type | Examples of where it lives | Good for | Trade-offs |
| --- | --- | --- | --- |
| **Built into your browser or phone** | Your Apple, Google or Microsoft account | Getting started for free, staying in one ecosystem | Can be awkward across different brands of devices and browsers |
| **Dedicated, cloud-synced** | A standalone app with browser extensions | Mixed devices, families, sharing, extra features | Usually a subscription; you're trusting the provider's security |
| **Offline or self-hosted** | A vault file on your devices, or your own server | Maximum control | You handle syncing and backups yourself |

Any of these is far better than reusing passwords. The rest of this checklist helps you pick a good one within the type you choose.

## The security essentials

These are the non-negotiables.

### 1. End-to-end ("zero-knowledge") encryption

Your vault should be encrypted on your device with a key derived from your master password **before** it's synced. The provider should store only encrypted data it can't read. Look for a clear security white paper explaining this, not just a slogan.

### 2. A slow, modern key derivation

The master password is turned into an encryption key using a deliberately slow function, so stolen vault data is expensive to attack. <span class="verify" data-verify="Confirm current OWASP guidance: Argon2id preferred; PBKDF2-HMAC-SHA256 with at least ~600,000 iterations if PBKDF2 is used.">Look for Argon2id, or PBKDF2 with a high iteration count (current OWASP guidance suggests hundreds of thousands of iterations).</span> Good providers publish these settings.

### 3. Independent security audits

Reputable providers hire outside firms to test their apps and infrastructure, and publish summaries of the results regularly. One audit years ago isn't enough.

### 4. Multifactor authentication for the vault

You should be able to protect the vault account with MFA, ideally a passkey or hardware security key, not only text-message codes. See our [guide to MFA](/learn/multifactor-authentication/).

### 5. An honest track record

Search for the provider's name plus "breach" or "security incident." Every company can have problems. What matters is whether they disclosed incidents quickly and clearly, explained what was affected, and fixed the causes.

## Features that make it usable

A password manager only protects you if you actually use it everywhere.

- **Works on all your devices and browsers**, including your phone's autofill.
- **A good generator**: adjustable length, character types, and passphrase support.
- **Passkey support**, so it can store and sync [passkeys](/learn/passkeys-explained/) as sites adopt them.
- **Security reports** that flag weak, reused and breached passwords.
- **Secure sharing** for family or work, without texting passwords.
- **Emergency access or account recovery** you understand before you need it.
- **Easy export** in a standard format, so you're never locked in.

## Red flags

- **No clear explanation of the encryption design**, or vague claims with no details.
- **The provider can reset your master password** and still show you your passwords. That means they can read your vault.
- **No independent audits** or bug bounty program.
- **Lots of permissions or ads** in a free app from an unknown developer.
- **Pressure to store everything, including your master password, in one place** with no recovery plan.

## Setting it up well

1. **Create a strong master password.** A random passphrase of five or six words is ideal: strong, and possible to type. Try the [passphrase generator](/passphrase-generator/).
2. **Never reuse the master password** anywhere else.
3. **Turn on MFA** for the vault account right away.
4. **Save your recovery kit or codes** somewhere safe offline.
5. **Import passwords** saved in your browser, then turn off the browser's built-in saving if you switched to a dedicated manager, so you have one source of truth.
6. **Fix your most important accounts first**: email, banking, your phone carrier, and your Apple, Google or Microsoft account. Then update the rest as you log in.

## Free vs. paid

Free options, including browser and phone managers and some open-source apps, are genuinely secure when set up well. Paid plans usually add family sharing, priority support, extra MFA options or breach monitoring. Choose based on the features you'll actually use. The most important thing is to pick one and start.

## The bottom line

Look for end-to-end encryption, published audits, strong MFA for the vault and an honest track record, then choose the one you'll find easiest to use on every device. A good password manager you actually use beats a perfect one you don't.
