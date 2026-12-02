---
title: How to Create a Strong Password
metaTitle: How to Create a Strong Password You Can Actually Use
description: What really makes a password strong, why length beats complexity, and a simple, repeatable way to create strong, unique passwords for every account.
category: Basics
published: 2026-12-01
order: 1
featured: true
relatedTools:
  - /random-password-generator/
  - /passphrase-generator/
  - /password-strength-checker/
references:
  - title: 'NIST SP 800-63B-4: Digital Identity Guidelines, Authentication and Authenticator Management'
    publisher: National Institute of Standards and Technology
    url: https://csrc.nist.gov/pubs/sp/800/63/b/4/final
  - title: Use Strong Passwords
    publisher: Cybersecurity and Infrastructure Security Agency (CISA)
    url: https://www.cisa.gov/secure-our-world/use-strong-passwords
  - title: Three random words
    publisher: UK National Cyber Security Centre
    url: https://www.ncsc.gov.uk/blog-post/three-random-words-or-thinkrandom-0
  - title: 'zxcvbn: Low-Budget Password Strength Estimation'
    publisher: USENIX Security Symposium 2016
    url: https://www.usenix.org/conference/usenixsecurity16/technical-sessions/presentation/wheeler
---

Most of us were taught that a strong password is short and complicated: a capital letter, a number, a symbol, and it changes every 90 days. That advice produced passwords like `Summer2024!`, which satisfy every rule and are still easy to crack. Here’s what actually works, and a simple way to do it for every account.

## What “strong” really means

A password is strong when an attacker **can’t guess it in any reasonable amount of time**. Attackers don’t try every possible combination in order. They start with what people actually choose: passwords from earlier breaches, dictionary words, names, dates, keyboard patterns, and the usual tweaks like a capital first letter or `!` on the end.

So strength comes down to three things:

1. **Length.** Every extra character multiplies the number of possibilities.
2. **Unpredictability.** The password must not follow a pattern a human (or a cracking tool) would try early.
3. **Uniqueness.** A password used on one site only can’t be reused against your other accounts when that site is breached.

Character variety (mixing in symbols and numbers) helps much less than people think, especially when it follows a predictable pattern.

## Length beats complexity

Compare two passwords:

- `Tr0ub4dor&3`: 11 characters with every character type, built from a dictionary word with common substitutions.
- `velvet harbor copper mint`: four random words, all lowercase.

The first *looks* complex, but cracking tools try look-alike substitutions automatically. The second is longer and was chosen at random, so there’s no pattern to exploit. Current U.S. government guidance agrees. <span class="verify" data-verify="Confirm NIST SP 800-63B-4 (final, 2025) length requirements: 15-character minimum for single-factor passwords, 8 when used with MFA, support at least 64 characters, and no composition rules.">NIST’s Digital Identity Guidelines recommend a minimum of 15 characters for passwords used on their own, ask services to allow at least 64 characters, and advise against composition rules that force a mix of character types.</span>

## The easiest way to create a strong password: don’t make it up

People are predictable even when trying to be random. We pick words that mean something, put capitals at the start, and put numbers at the end. The most reliable fix is to let a computer choose:

- **For passwords a password manager will remember:** use a [random password generator](/random-password-generator/) with 16–20+ characters. You never need to type or remember it.
- **For the few passwords you must remember and type:** use a [passphrase generator](/passphrase-generator/) to get five or six random words, or the [memorable password generator](/memorable-password-generator/) for words mixed with a number and symbol.

LavenderCipher’s generators use your browser’s cryptographically secure random number generator, so every option is equally likely and nothing is sent anywhere.

## If you must create one yourself

If you can’t use a generator, here’s how to reduce the damage of human predictability:

- **Use several unrelated words**, not a sentence or quote. The UK’s National Cyber Security Centre popularized “three random words” as a memorable baseline; more words are stronger.
- **Make it long.** Aim for at least 15 characters.
- **Avoid anything about you**: names, pets, birthdays, addresses, teams, or hobbies that appear on your social media.
- **Don’t rely on substitutions** like `@` for `a` or `0` for `o`. They add almost no strength.
- **Don’t build variations** of an old password (`Fluffy2023!` → `Fluffy2024!`). Attackers who have the old one will try the new one.

Then test a *similar* password in the [strength checker](/password-strength-checker/). It shows exactly which patterns it found.

## One account, one password

Even a perfect password becomes a liability if you reuse it. When one site is breached, attackers try the leaked email-and-password pairs on many other services, an attack called *credential stuffing*. A unique password per account means a breach stays contained. [Read why reuse is so dangerous](/learn/why-password-reuse-is-dangerous/).

Remembering dozens of unique passwords is unrealistic, which is exactly what [password managers](/learn/password-manager-benefits/) are for. You remember one strong passphrase, and the manager remembers everything else.

## Do you need to change passwords regularly?

Not on a schedule. Forced periodic changes tend to produce weaker, predictable passwords. <span class="verify" data-verify="Confirm NIST SP 800-63B-4 says verifiers should not require periodic password changes but must force a change on evidence of compromise.">NIST’s guidance says services shouldn’t require periodic changes, but should require a change when there’s evidence a password has been compromised.</span> Change a password when:

- the service reports a breach,
- it appears in the [breach checker](/password-breach-checker/),
- you shared it, typed it on a device you don’t trust, or suspect phishing.

## Add a second layer

A strong password protects you against guessing. It doesn’t protect you if the password is phished or captured by malware. Turning on [multifactor authentication](/learn/multifactor-authentication/) means a stolen password alone isn’t enough to get in.

## Quick checklist

- At least 15 characters, or 5–6 random words
- Generated randomly, not invented
- Never reused across accounts
- Stored in a password manager
- Not found in known breaches
- Protected by multifactor authentication where available
