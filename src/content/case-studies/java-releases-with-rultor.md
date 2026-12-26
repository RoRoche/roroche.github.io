---
title: From Laptop Releases to Reproducible Delivery
description: How I moved four Java libraries and tools from manual releases to a shared release process with Rultor and Maven Central.
domain: Automation
context: Open source
draft: false
date: 2026-12-26
role: Open source maintainer
challenge: How can I release four Java projects without relying on the state of my laptop?
card:
  ['Java releases', 'with Rultor', 'From a GitHub request to Maven Central.']
diagramAlt: A maintainer requests a version. Rultor verifies authorization, prepares a checkout, checks the tag and commits the version. Maven builds, tests, signs and submits the artifacts. Rultor reports back on GitHub.
diagram: |
  flowchart TD
      A[Maintainer requests a version on GitHub] --> B[Rultor checks authorization]
      B --> C[Isolated checkout and release environment]
      C --> D[Validate the tag and set the Maven version]
      D --> E[Commit the version change]
      E --> F[Build, test and sign with Maven]
      F --> G[Submit artifacts to Maven Central]
      G --> H[Report the outcome on GitHub]
---

I can request a release from my phone. The reason I care is what that tells me about my laptop. If it disappeared tomorrow, I could still ship the next version of every Java project I maintain.

## Context

I maintain four Java projects. Three are libraries, [eoconfig](/open-source/eoconfig/), [eorules](/open-source/eorules/) and [kstreamsmatchers](/open-source/kstreamsmatchers/). The fourth is a [Maven plugin that generates class diagrams](/open-source/class-diagram-maven-plugin/). They solve different problems, but publishing a new version asks much the same of me each time.

## The challenge

I used to run the release commands by hand on my laptop. The repository held the code. My workstation supplied the JDK, Maven settings, signing keys and working tree. I supplied the memory of what to run next.

A passing build on GitHub gave me evidence about a commit. It told me little about the state of the directory from which I was about to publish. Even a small local change could make those two things diverge.

## My role

As the maintainer, I decide whether a change is ready for users and which version it deserves. I wanted to keep that decision and make everything that follows it repeatable across the four repositories.

## Decisions and trade-offs

| Option                            | What it would give me                                                          | What I would still need to manage                                                            |
| --------------------------------- | ------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------- |
| A local release script            | A versioned sequence of commands                                               | The workstation, its credentials and the link between my local state and the reviewed commit |
| A GitHub Actions release workflow | A managed runner and a familiar place to review runs                           | The release trigger, authorization rules, tagging and signing workflow                       |
| Rultor                            | A release request in a GitHub discussion and an isolated execution environment | A separate service to trust, a container image and the release assets it needs               |

Yegor Bugayenko’s work introduced me to Rultor. Two things persuaded me to use it. I could ask for a release where I already discussed the project, and the build could run in a fresh environment away from my machine.

GitHub Actions remains part of the design. In eoconfig, the [Java workflow](https://github.com/RoRoche/eoconfig/blob/main/.github/workflows/build-java.yml) runs Maven verification and mutation testing. Rultor gives me a separate, explicit way to request a release. A team with a mature GitHub Actions release workflow might reasonably keep both responsibilities there.

## Implementation

Here is an illustrative exchange from the workflow I present in my talk. The version is an example, and the response summarizes the bot’s behavior.

> **Maintainer** — @rultor release, tag is `1.4.0`
>
> **Rultor** — Acknowledges the request, runs the release and reports the outcome in the discussion.

<!-- workflow -->

The [eoconfig release configuration](https://github.com/RoRoche/eoconfig/blob/main/.rultor.yml) checks the requested tag before changing the project version. This is the first line of the release script.

```bash
[[ "${tag}" =~ ^[0-9]+\.[0-9]+\.[0-9]+$ ]] || exit -1
```

That check accepts three numeric components. It rejects a suffix such as `-SNAPSHOT`. Deciding whether a change warrants a major version remains my responsibility.

After preparing the signing environment, the script ends with these commands.

```bash
mvn versions:set "-DnewVersion=${tag}" -Dstyle.color=never
git commit -am ":bookmark: ${tag}"
mvn -B -P release --settings ../settings.xml clean deploy
```

The [Maven release profile](https://github.com/RoRoche/eoconfig/blob/main/pom.xml) binds GPG signing to the verify phase. Rultor supplies the release environment and marks the settings file as sensitive. The repository describes how the pieces fit together without putting credentials in the release request.

## Results

I now use the same release procedure across all four projects. I can authorize a release from any device with access to GitHub. I no longer need to prepare a local checkout, switch JDKs or remember the commands for signing and deployment.

When I need to investigate a release, I can start with the request, inspect the execution log and follow the version change in Git. That gives me a much better starting point than a terminal history on one machine.

## Lessons learned

Moving execution off my laptop made the procedure reproducible. It also made the remaining dependencies easier to see. For example, the configuration names a container image without pinning its digest. Two runs can therefore use different tool versions. I would need tighter controls and artifact comparisons to claim byte-for-byte reproducibility.

The most useful question I can ask of any release tool is simple. Can I reconstruct what happened after I approved the release?

## Engineering principles in action

[Automate the friction](/manifesto/#07-automation) describes the boundary I chose. I still decide what to ship. The automation carries out the mechanical steps and leaves evidence for the next investigation.

## Related resources

- [Stop releasing from your laptop! — conference abstract](/talks/#nobody-should-release-from-their-laptop)
- [Why Quality Makes You Faster](/articles/why-quality-makes-you-faster/)
- Compare the release scripts for [eorules](https://github.com/RoRoche/eorules/blob/main/.rultor.yml), [kstreamsmatchers](https://github.com/RoRoche/kstreamsmatchers/blob/main/.rultor.yml) and [class-diagram-maven-plugin](https://github.com/RoRoche/class-diagram-maven-plugin/blob/main/.rultor.yml).
