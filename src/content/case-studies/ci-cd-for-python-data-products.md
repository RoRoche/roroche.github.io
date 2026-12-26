---
title: Bringing CI/CD to a Python Data Engineering Team
description: How a move to GitLab gave five data engineers a starting point for automated delivery and how their tech leads took ownership of the pipelines.
domain: Technical leadership
context: Professional experience
draft: false
date: 2026-12-26
role: Technical consultant
challenge: How can five data engineers move from manual deployments to a pipeline they can maintain themselves?
card:
  [
    'CI/CD for Python',
    'data products',
    'Handing over a GitLab pipeline to the team.',
  ]
diagramAlt: The move to GitLab led to a reference pipeline and automated checks and deployments. After handover the tech leads extended the pipeline while I documented decisions and coached the team.
diagram: |
  flowchart TD
      A[Manual deployments] --> B[Move to GitLab]
      B --> C[Reference pipeline in GitLab CI]
      C --> D[Automated checks and deploys]
      D --> E[Tech leads take ownership]
      E --> F[Pipeline changes]
      E --> G[Coaching and docs]
      F --> H[Team owns delivery]
      G --> H
---

The part of this engagement I’m proudest of happened after I handed over the pipelines. The tech leads kept improving them. Each change they made was evidence that the team could adapt the delivery process without depending on me.

## Context

I spent a year advising a team of five data engineers building data products in Python on Databricks. Two had extensive software engineering experience. The other three were still learning those practices. I joined as a technical consultant working across teams, with a background in software engineering and a lot to learn about their data platform.

## The challenge

The team deployed manually and had no CI/CD pipelines. Constraints on where the source code could be hosted also meant the team had to move to a different platform.

The move to GitLab brought two changes into the same working day. Engineers had to find their way around a new merge request interface while learning how automated checks would affect their work. Even someone who knew exactly what to look for in a peer review had to relearn where to do it.

## My role

I took responsibility for getting a reference pipeline working and introducing the quality checks. The tech leads would own the pipelines. My role changed at handover, when I turned my attention to documentation and coaching the team as a group.

## Decisions and trade-offs

I started with a working pipeline. A written standard would have been quicker to circulate, but a real run gave five engineers with different levels of experience something concrete to discuss. We could look at the same failing check and ask what the author of the merge request should do next.

The trade-off was ownership. Building the first version myself gave the team a starting point quickly. It also created a risk that every future change would come back to me. Giving the tech leads control of the pipelines while I was still available to support the team helped address that risk.

## Implementation

The team used pip for Python dependencies, pytest for unit tests, Docker in the delivery environment and Databricks for the data products. I set up Ruff, Black, mypy and SonarQube alongside the GitLab CI work.

Each tool answered a different question during review. Black handled formatting. Ruff flagged lint issues. Mypy checked type assumptions. SonarQube gave the team a broader view of code quality. The engineers worked progressively toward meeting the quality gates.

Over the year, the work split into two parallel efforts. The tech leads extended the pipelines while I helped the team understand the decisions behind them.

<!-- workflow -->

Some friction came from the way GitLab presented merge requests and peer reviews. That distinction mattered. An engineer struggling to find a review action in a new interface can still be fully committed to peer review. The documentation and group sessions gave us a way to address the practical difficulties together.

## Results

Deployments ran automatically. Unit tests took less time to execute. The engineers progressively improved the code to satisfy the linting gates, and the new practices became part of the team’s routine.

The clearest sign of autonomy came from the tech leads. They took the reference pipeline further and continued to develop it as the team’s needs evolved. Their ability to change it was a stronger signal of adoption than the number of successful runs I could have counted during my assignment.

## Lessons learned

I came in knowing how to build a delivery pipeline. I had to learn which parts of that experience would help people working on data products. The distinction became clearest at handover. I could explain why a check existed, while the engineers closest to the data could decide how it should evolve.

The next time I enter an unfamiliar domain, I’ll start by asking which decisions the team needs to make independently after I leave. That question changes what I build first, what I document and when I hand over responsibility.

## Engineering principles in action

- [Leadership is measured by the growth of others](/manifesto/#10-leadership). The tech leads’ work after handover is the result I look back on first.
- [Developer experience is an engineering responsibility](/manifesto/#11-developer-experience). Learning a new review interface was part of the migration work.
- [Knowledge grows when it’s passed on](/manifesto/#12-sharing). Documentation and group coaching let the team work through the reasoning behind the checks.

## Related resources

- [Why Quality Makes You Faster](/articles/why-quality-makes-you-faster/)
- [Why is your CI annoying your developers? — conference abstract](/talks/#quality-gates)
- [Code less. Impact more. — conference abstract](/talks/#code-less-lead-more)
