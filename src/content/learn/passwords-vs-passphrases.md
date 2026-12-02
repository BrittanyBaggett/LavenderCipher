---
title: 'Passwords vs. Passphrases: Which Is Better?'
description: Random passwords and random-word passphrases can both be excellent. Here’s how they compare on strength, memorability and convenience, and when to use each.
category: Basics
published: 2026-12-01
order: 2
featured: true
relatedTools:
  - /passphrase-generator/
  - /random-password-generator/
references:
  - title: EFF Dice-Generated Passphrases
    publisher: Electronic Frontier Foundation
    url: https://www.eff.org/dice
  - title: 'Deep Dive: EFF’s New Wordlists for Random Passphrases'
    publisher: Electronic Frontier Foundation
    url: https://www.eff.org/deeplinks/2016/07/new-wordlists-random-passphrases
  - title: Three random words
    publisher: UK National Cyber Security Centre
    url: https://www.ncsc.gov.uk/blog-post/three-random-words-or-thinkrandom-0
  - title: 'NIST SP 800-63B-4: Digital Identity Guidelines, Authentication and Authenticator Management'
    publisher: National Institute of Standards and Technology
    url: https://csrc.nist.gov/pubs/sp/800/63/b/4/final
---

“Should I use a password or a passphrase?” is one of the most common security questions, and the honest answer is that **both can be excellent when they’re random.** The difference is mainly about how you’ll use them.

## Definitions

A **random password** is a string of characters chosen independently at random, such as `q7#Lx2!vRm9@Tp4&`. A **passphrase** is a sequence of words, such as `crumpet anchovy skeletal unbent mascot reveal`. When we say *passphrase* here, we mean words chosen **at random from a large list**, not a sentence you made up.

## Strength: it’s about the math, not the look

Strength depends on how many equally likely possibilities a generator could have produced, measured in bits of [entropy](/learn/password-entropy-explained/).

| Type | Pool per unit | Bits per unit | Example length for ~78 bits |
| --- | --- | --- | --- |
| Random characters (A–Z, a–z, 0–9, symbols) | 89 characters | ≈ 6.5 | 12 characters |
| Random words (EFF Large Wordlist) | 7,776 words | ≈ 12.9 | 6 words |

So a 12-character random password and a 6-word random passphrase are roughly equally strong, even though the passphrase is much longer when typed out. That length makes no difference to an attacker who knows the method. What matters is the number of possibilities.

The important caveat: these numbers only hold when a **computer** picks the characters or words. A passphrase you invent, like a lyric, a quote, or “ilovemydogbuddy”, follows language patterns that attackers model, so it’s far weaker than its length suggests.

## Memorability and typing

This is where passphrases shine. Six ordinary words are easy to picture and type, even on a phone or TV remote. A random 16-character string usually ends up on a sticky note.

| | Random password | Random passphrase |
| --- | --- | --- |
| Easy to remember | Hard | Much easier |
| Easy to type | Awkward symbols | Plain words, mostly lowercase |
| Length on screen | Short | Long |
| Accepted by every site | Usually | Usually; some sites cap length |
| Best stored in | A password manager | Your memory (for a few) or a manager |

## When to use each

**Use a random password when** a password manager will fill it in for you. That covers most of your accounts. Compact random passwords also fit sites with short maximum lengths. Our [random password generator](/random-password-generator/) defaults to 20 characters.

**Use a passphrase when** you have to remember or type it yourself, for example:

- your password manager’s master password,
- your computer or phone login,
- your primary email account (also protect it with [MFA](/learn/multifactor-authentication/)),
- Wi-Fi passwords you share with guests.

Our [passphrase generator](/passphrase-generator/) uses the EFF Large Wordlist and shows the entropy of each result.

## “But sites require a number and a symbol”

Some sites still enforce composition rules. With a passphrase, add a random number and symbol (our generator can do this for you) or use the [memorable password generator](/memorable-password-generator/), which mixes random words with a number and a symbol. <span class="verify" data-verify="Confirm NIST SP 800-63B-4 language that verifiers SHALL NOT impose composition rules.">Current NIST guidance advises services not to impose these composition rules at all</span>, but many still do.

## Common passphrase mistakes

- **Choosing the words yourself.** Let a generator pick. People choose related or common words.
- **Too few words.** Three random words are a reasonable floor for low-risk use. Aim for five or six for important accounts.
- **Famous phrases.** `correcthorsebatterystaple` is a well-known example phrase and is likely on attackers’ lists.
- **Rearranging for “better” words.** Swapping out words you don’t like reduces randomness.

## The bottom line

Random is what makes either option strong. Let a password manager handle random passwords for most accounts, and use a randomly generated passphrase for the handful you need to remember.
