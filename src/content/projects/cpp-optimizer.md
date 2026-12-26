---
slug: "cpp-optimizer"
order: 2
title: "C++ Optimization Assistant"
cardTitle: "C++ Optimization Assistant"
category: "AI-assisted optimization"
summary: "Built a Python optimizer that uses Clang to guide LLM rewrites of C/C++. It keeps only faster versions that pass output checks."
description: "I built a Python tool that tests and benchmarks LLM rewrites of C/C++ programs. It cut average runtime by 66.4% across 22 custom benchmarks compared with Clang -O3 on an Apple M4."
role: "Optimization pipeline · Job orchestration · Web UI"
context: "Local C/C++ optimization"
technology: "Python · Go · Clang · FastAPI · PostgreSQL · React · Docker"
tags: ["Python", "Go", "Clang", "FastAPI", "PostgreSQL", "Docker"]
result: "≈70% average execution-time reduction"
visual: "optimizer"
image: "/assets/optimizer.webp"
imageAlt: "C++ optimizer upload and configuration view beside a validated optimization result"
benchmarkNote: "22 custom benchmarks · Apple M4 · Clang -O3 baseline. Rounded average includes unchanged cases."
links:
  [
    {
      "label": "View source ↗",
      "href": "https://github.com/atshah29/Cpp-optimize-assistant",
    },
  ]
---

## The problem

An LLM can suggest a rewrite that silently changes a result or slows down a program. My optimizer checks each proposal against the best version so far and returns a diff the developer can review.

<figure><button class="figure-button" data-zoom aria-label="Enlarge: Optimizer configuration and validated improvement"><img src="/assets/optimizer.webp" alt="Optimizer upload settings beside an accepted change reducing the example workload’s median runtime from 264.64 ms to 7.13 ms" loading="lazy" width="1774" height="887"></button><figcaption>One example run reduced median runtime from 264.64 ms to 7.13 ms and passed the final output checks. Select image to enlarge.</figcaption></figure>

## Job architecture

I separated the API from long-running jobs. FastAPI validates uploads and queues jobs in PostgreSQL. A Go worker launches the Python optimizer and reports progress to the React UI.

<figure class="job-trace" data-job-trace="run" aria-label="Interactive example of an optimization job">
  <div class="trace-controls" role="group" aria-label="Choose a job path" hidden>
    <button type="button" data-trace-choice="run" aria-pressed="true"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M6 3.5 16 10 6 16.5Z"/></svg>Normal run</button>
    <button type="button" data-trace-choice="cancel" aria-pressed="false"><svg viewBox="0 0 20 20" aria-hidden="true"><rect x="4" y="4" width="12" height="12" rx="2"/></svg>Cancel job</button>
    <button type="button" data-trace-choice="lost" aria-pressed="false"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M1 10h4l3-7 4 14 3-7h4"/></svg>Worker lost</button>
  </div>
  <div class="trace-map" aria-hidden="true">
    <div class="trace-node"><svg viewBox="0 0 96 80"><use href="/assets/optimizer-nodes.svg#browser"/></svg><b>React</b><span>Upload</span></div>
    <i class="trace-wire"><i></i></i>
    <div class="trace-node"><svg viewBox="0 0 96 80"><use href="/assets/optimizer-nodes.svg#api"/></svg><b>FastAPI</b><span>Validate</span></div>
    <i class="trace-wire"><i></i></i>
    <div class="trace-node"><svg viewBox="0 0 96 80"><use href="/assets/optimizer-nodes.svg#queue"/></svg><b>PostgreSQL</b><span>Queue</span></div>
    <i class="trace-wire trace-down"><i></i></i>
    <div class="trace-node"><svg viewBox="0 0 96 80"><use href="/assets/optimizer-nodes.svg#worker"/></svg><b>Go worker</b><span>Claim job</span></div>
    <i class="trace-wire trace-back"><i></i></i>
    <div class="trace-node"><svg viewBox="0 0 96 80"><use href="/assets/optimizer-nodes.svg#pipeline"/></svg><b>Python</b><span>LLM edits</span></div>
    <i class="trace-wire trace-back"><i></i></i>
    <div class="trace-node"><svg viewBox="0 0 96 80"><use href="/assets/optimizer-nodes.svg#sandbox"/></svg><b>Docker</b><span>Test &amp; time</span></div>
  </div>
  <figcaption>
    <div class="trace-outcome" aria-live="polite" aria-atomic="true">
      <p data-trace-result="run"><strong>Report ready</strong>Python tests proposed edits in Docker. Go verifies that the report and source archive exist before marking the job complete.</p>
      <p data-trace-result="cancel" hidden><strong>Cancellation confirmed</strong>FastAPI records the request in PostgreSQL. On its next heartbeat, Go signals Python to stop the processes and remove the container.</p>
      <p data-trace-result="lost" hidden><strong>Failed without retry</strong>After 90 seconds without a heartbeat, the next available worker marks the job as failed. Manual retries prevent silent repeat calls to the model.</p>
    </div>
    <button class="trace-replay" type="button" hidden aria-label="Replay job animation" title="Replay job animation"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M3 3v5h5M3.5 8a7 7 0 1 1 .6 5.4"/></svg></button>
  </figcaption>
</figure>

### Why one worker by default?

I defaulted to one worker because concurrent benchmarks compete for CPU time and obscure small gains. With multiple workers, each claims a job atomically using PostgreSQL’s `FOR UPDATE SKIP LOCKED`. A claim token prevents stale workers from overwriting results.

## Optimization workflow

<div class="flow"><div><b>01</b><span>Upload a file or ZIP and specify build settings and workloads.</span></div><div><b>02</b><span>Build, validate, and time the original project.</span></div><div><b>03</b><span>Select code using Clang, timings, and optional profiling.</span></div><div><b>04</b><span>Request a structured edit from the LLM.</span></div><div><b>05</b><span>Apply exact matches to a copy of the best version.</span></div><div><b>06</b><span>Compile, check outputs, and compare repeated runs.</span></div><div><b>07</b><span>Keep improvements and feed rejections back to the model.</span></div><div><b>08</b><span>Recheck against the original, then return the project, diff, and report.</span></div></div>

### Source context and model proposals

I used libclang’s abstract syntax tree (AST) to locate functions and symbols. If a whole file exceeds the roughly 8 KB source budget, the optimizer selects functions, nearby declarations, and helpers. Callgrind profiles can guide it toward hotspots.

The Groq-hosted `openai/gpt-oss-120b` model receives source text, timing and profiling data, constraints, and feedback from earlier attempts. Test files are excluded from edits, and the pipeline checks protected benchmark drivers.

### Candidate lifecycle

The optimizer keeps the original, best version, and candidate separate. It skips duplicate candidates and refreshes analysis after a successful edit. It stops after two unsuccessful proposals or when it reaches the attempt limit.

### Execution boundary

By default, each evaluation runs in a temporary Docker container with read-only inputs, resource limits, no network, and an unprivileged user with capabilities dropped. The host makes model calls. Trusted local projects can run natively.

### Final output

If final confirmation fails, the optimizer restores the original. The download preserves the project structure and includes a unified diff, measurements, and proposal history.

## Implementation decisions

### Keep the project intact

The optimizer preserves headers and multi-file build targets. Developers can also compile or benchmark a project without making model calls.

### Separate suggestions from acceptance

The backend tests each rewrite with fresh fixtures. Every candidate must compile, exit successfully, and match stdout, stderr, and declared output files on every supplied test case.

### Control the measurement

After warmups, Python alternates which version runs first. It resamples paired timing rounds 2,000 times to estimate the lower bound of a 95% bootstrap confidence interval. That conservative estimate of the speedup must meet the configured threshold.

The worker rejects material slowdowns on individual workloads and baselines under 5 ms. Profiling runs separately to keep instrumentation overhead out of the measurements.

## Evaluation

I compared 22 custom benchmarks against Clang `-O3` on an Apple M4. I evaluated five LLVM programs separately.

<figure class="optimizer-results">
  <figcaption>Mean runtime reduction</figcaption>
  <div><b>22 custom benchmarks</b><strong>66.4%</strong><svg aria-hidden="true"><rect width="66.4%" height="100%"/></svg><span>20 improved · 2 unchanged</span></div>
  <div><b>5 LLVM test-suite programs</b><strong>21.6%</strong><svg aria-hidden="true"><rect width="21.6%" height="100%"/></svg><span>3 improved · 2 unchanged</span></div>
</figure>

<details class="details"><summary>How I calculated the results</summary><p>For each program I summed median runtimes across workloads, then averaged the percentage reductions across programs. Unchanged programs count as zero. The ≈70% headline rounds 66.4% to the nearest ten percentage points.</p><p>Both versions used identical build settings. Timings include startup and program I/O and exclude compilation and fixture preparation.</p></details>

### LLVM subset

My harness pins five LLVM `SingleSource/Benchmarks/Shootout-C++` programs, verifies source hashes and reference outputs, and protects benchmark drivers. The prime sieve led with a **69.2% runtime reduction**. Matrix multiplication and linked lists improved. Arrays and heapsort were unchanged.

<a href="https://github.com/atshah29/Cpp-optimize-assistant/tree/main/benchmarks/llvm" data-umami-event="github_click" data-umami-event-destination="https://github.com/atshah29/Cpp-optimize-assistant/tree/main/benchmarks/llvm" target="_blank" rel="noopener noreferrer">Explore the LLVM subset and evaluation policy ↗</a>

## Validation scope

Output checks cover only the workloads supplied. They depend on representative tests and deterministic outputs. Untested inputs can still behave differently.

The local database and project files last for one session. Download results before shutting down.

Source code for the <a href="https://github.com/atshah29/Cpp-optimize-assistant/tree/main/go-worker" data-umami-event="github_click" data-umami-event-destination="https://github.com/atshah29/Cpp-optimize-assistant/tree/main/go-worker" target="_blank" rel="noopener noreferrer">Go worker</a>, <a href="https://github.com/atshah29/Cpp-optimize-assistant/blob/main/pipeline.py" data-umami-event="github_click" data-umami-event-destination="https://github.com/atshah29/Cpp-optimize-assistant/blob/main/pipeline.py" target="_blank" rel="noopener noreferrer">optimization pipeline</a>, <a href="https://github.com/atshah29/Cpp-optimize-assistant/blob/main/context.py" data-umami-event="github_click" data-umami-event-destination="https://github.com/atshah29/Cpp-optimize-assistant/blob/main/context.py" target="_blank" rel="noopener noreferrer">context selection</a>, and <a href="https://github.com/atshah29/Cpp-optimize-assistant/blob/main/worker.py" data-umami-event="github_click" data-umami-event-destination="https://github.com/atshah29/Cpp-optimize-assistant/blob/main/worker.py" target="_blank" rel="noopener noreferrer">evaluation worker</a>.
