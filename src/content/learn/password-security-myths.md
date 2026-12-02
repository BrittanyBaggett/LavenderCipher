---
title: 10 Common Password Security Myths
metaTitle: 'Password Myths Debunked: 10 Things That Aren’t True'
description: From “complex beats long” to “change your password every 90 days,” here are ten popular pieces of password advice that don’t hold up, and what to do instead.
category: Myths
published: 2026-12-01
order: 9
featured: false
relatedTools:
  - /password-strength-checker/
  - /passphrase-generator/
references:
  - title: 'NIST SP 800-63B-4: Digital Identity Guidelines, Authentication and Authenticator Management'
    publisher: National Institute of Standards and Technology
    url: https://csrc.nist.gov/pubs/sp/800/63/b/4/final
  - title: Three random words
    publisher: UK National Cyber Security Centre
    url: https://www.ncsc.gov.uk/blog-post/three-random-words-or-thinkrandom-0
  - title: Password Storage Cheat Sheet
    publisher: OWASP
    url: https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html
  - title: More than a Password (MFA)
    publisher: Cybersecurity and Infrastructure Security Agency (CISA)
    url: https://www.cisa.gov/MFA
---

Password advice has changed a lot in the last decade, but old rules linger on websites, in workplaces and in our heads. Here are ten common myths, and what the evidence actually supports.

## Myth 1: “A complex password is a strong password”

`P@ssw0rd!` has uppercase, lowercase, a number and symbols, and it’s one of the first passwords attackers try. Cracking tools apply common substitutions and patterns automatically. **What matters is length and randomness.** A long, randomly generated password or passphrase beats a short “complex” one. [See how cracking works](/learn/how-password-cracking-works/).

## Myth 2: “You should change your password every 90 days”

Forced rotation tends to produce predictable changes (`Spring2025!` → `Summer2025!`) that attackers anticipate. <span class="verify" data-verify="Confirm NIST SP 800-63B-4: no periodic change requirement; change on evidence of compromise.">NIST’s guidelines say services shouldn’t force periodic password changes, but should require a change if there’s evidence of compromise.</span> **Change a password when there’s a reason**: a breach, a phishing incident, or sharing it.

## Myth 3: “Swapping letters for symbols makes a password secure”

Replacing `a` with `@`, `o` with `0` or `e` with `3` was clever once. Today every cracking tool tries these swaps automatically, so they add almost no strength. The [strength checker](/password-strength-checker/) flags them for this reason.

## Myth 4: “A long sentence I made up is as good as a random passphrase”

Length helps, but human-chosen phrases follow grammar and common word patterns, and famous quotes and lyrics are already in attackers’ dictionaries. **Random words chosen by a generator** are much stronger for the same length. [Passwords vs. passphrases](/learn/passwords-vs-passphrases/).

## Myth 5: “If my password is strong, I can reuse it”

Strength protects against guessing. Reuse exposes you to something else: when any site storing that password is breached, attackers try it everywhere. A strong reused password can be as vulnerable as a weak one. [Why reuse is dangerous](/learn/why-password-reuse-is-dangerous/).

## Myth 6: “Password managers put all your eggs in one basket”

They do concentrate risk, and in exchange they make unique, strong passwords practical everywhere, which removes far bigger risks. Reputable managers encrypt your vault so the provider can’t read it. Protect the manager with a strong master passphrase and MFA. [Password manager benefits and risks](/learn/password-manager-benefits/).

## Myth 7: “Nobody would bother hacking my account”

Most attacks aren’t personal. Automated tools try leaked passwords against millions of accounts at once. Ordinary accounts are valuable for sending spam and scams, reselling, stealing saved payment details and loyalty points, and reaching your contacts.

## Myth 8: “Security questions keep my account safe”

Answers to questions like your mother’s maiden name or first school are often public or guessable. <span class="verify" data-verify="Confirm NIST SP 800-63B-4 prohibits knowledge-based authentication / security questions for password recovery or as prompts.">NIST advises services not to use them.</span> If you must set them, treat the answers like passwords: random and stored in your password manager.

## Myth 9: “A password that isn’t in any breach must be safe”

Breach checkers only know about breaches that became public and were collected. A password can be absent from every list and still be weak enough to guess quickly. Use the [breach checker](/password-breach-checker/) **and** the strength checker, and keep every password unique.

## Myth 10: “MFA makes passwords unimportant”

MFA is one of the best protections you can add, but it isn’t universal. Some services don’t offer it, some recovery flows bypass it, and weaker forms like SMS codes can be phished or intercepted. Strong, unique passwords and MFA work best together. [A practical guide to MFA](/learn/multifactor-authentication/).

## What actually works

- Long, randomly generated passwords or passphrases
- A unique password for every account
- A password manager to keep track of them
- Multifactor authentication, ideally passkeys or security keys
- Changing passwords when there’s evidence of compromise, not on a schedule
