---
slug: "cpp-optimizer"
order: 2
title: "C++ Optimization Assistant"
cardTitle: "C++ Optimization Assistant"
category: "AI-assisted optimization"
summary: "Built an LLM-assisted C/C++ optimizer that compiles, checks outputs, and benchmarks proposed edits before keeping measured improvements."
description: "An AI-assisted C/C++ optimization tool that validates source changes and measures their effect on execution time."
role: "Personal project · Full-stack development"
context: "Local C/C++ optimization"
technology: "C++ · Clang · Python · Go · PostgreSQL · FastAPI · React · Docker"
tags: ["C++", "Clang", "Go", "PostgreSQL", "FastAPI / React", "Applied AI"]
result: "≈70% average execution-time reduction"
visual: "optimizer"
image: "/assets/optimizer.webp"
imageAlt: "C++ optimizer upload and configuration view beside a validated optimization result"
benchmarkNote: "22 custom benchmarks · Apple M4 · Clang -O3 baseline. Rounded average; includes unchanged cases."
links:
  [
    {
      "label": "View source ↗",
      "href": "https://github.com/atshah29/Cpp-optimize-assistant",
    },
  ]
---

## The problem

An LLM can suggest a convincing rewrite that breaks a test or slows down the program. I built a local workbench that compiles each candidate, checks its outputs, and measures it against the best version so far. Developers get a reviewable diff that preserves their project structure.

<figure><button class="figure-button" data-zoom aria-label="Enlarge: Optimizer configuration and validated improvement"><img src="/assets/optimizer.webp" alt="Optimizer upload settings beside an accepted change reducing the example workload’s median runtime from 264.64 ms to 7.13 ms" loading="lazy" width="1774" height="887"></button><figcaption>Upload and results views from an example optimization run. The workload’s median runtime fell from 264.64 ms to 7.13 ms, with output checks and final confirmation passing. The benchmark-suite results are summarized below. Select image to enlarge.</figcaption></figure>

## Job architecture

I moved job execution out of FastAPI and into a Go service. FastAPI validates uploads and queues jobs in PostgreSQL. React tracks progress while the Go worker runs the Python optimizer.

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
      <p data-trace-result="run"><strong>Report ready</strong>The LLM suggests edits. Python tests them in isolated Docker containers. Go checks for the report and source archive before marking the job complete.</p>
      <p data-trace-result="cancel" hidden><strong>Cancellation confirmed</strong>FastAPI records the request in PostgreSQL. On its next heartbeat, the Go worker signals Python to stop the running processes and remove the Docker container.</p>
      <p data-trace-result="lost" hidden><strong>Failed without retry</strong>After 90 seconds without a heartbeat, the next queue check marks the job as failed. I left retries to the user so a crash can’t silently repeat model calls.</p>
    </div>
    <button class="trace-replay" type="button" hidden aria-label="Replay job animation" title="Replay job animation"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M3 3v5h5M3.5 8a7 7 0 1 1 .6 5.4"/></svg></button>
  </figcaption>
</figure>

### Why one worker by default?

PostgreSQL row locks let Go workers claim jobs without taking the same job twice. A token on each claim prevents a stale worker from overwriting the result. I defaulted to one worker because simultaneous benchmarks compete for CPU time and make small speed differences harder to trust.

## Optimization workflow

<div class="flow"><div><b>01</b><span>Upload a source file or ZIP and define build settings and representative workloads.</span></div><div><b>02</b><span>Compile and validate the original project, then measure baseline performance.</span></div><div><b>03</b><span>Select source context using Clang AST locations and optional profiling, alongside workload timings and recent attempt feedback.</span></div><div><b>04</b><span>Ask the LLM to propose targeted source edits in a structured response.</span></div><div><b>05</b><span>Apply valid exact-match edits to a temporary copy of the current best project.</span></div><div><b>06</b><span>Compile the candidate, check behavior on supplied workloads, and repeatedly compare performance with the current best.</span></div><div><b>07</b><span>Retain accepted improvements and provide rejection feedback to later attempts.</span></div><div><b>08</b><span>Confirm the retained version against the original. Restore the original if confirmation fails, and return the project, diff, and report.</span></div></div>

### Source context and model proposals

libclang provides symbol names and source locations. The context selector includes complete files when they fit, or selects function ranges, nearby declarations, and referenced helpers within an approximately 8 KB source budget. Optional Callgrind output helps prioritize hotspots; later attempts can rotate through other functions.

The Groq-hosted `openai/gpt-oss-120b` model receives source text, timing/profile information, edit constraints, and recent feedback. It returns structured exact-match edits. The pipeline excludes test sources from editable files and checks configured protected benchmark drivers. The model proposes edits while deterministic backend code controls validation and acceptance. Clang AST information selects source context for the model.

### Candidate lifecycle

The original, current best, and each candidate remain separate copies. Rejected edits never replace the current best; repeated candidate contents are detected to avoid redundant benchmarks. After an accepted change, the pipeline refreshes analysis and profiling while retaining the original output references. It stops after two unsuccessful proposals or when the configured attempt budget ends.

### Execution boundary

The host runner starts a worker inside a temporary Docker container using a reusable toolchain image. Inputs are mounted read-only; the container has no network, drops capabilities, runs as an unprivileged user, and has resource limits. The worker compiles and evaluates the project. Model requests occur separately on the host. Native mode runs the worker directly for trusted local code.

### Final output

A retained improvement is checked again against the original project. If that comparison fails, the pipeline restores the original. The download includes the project, a unified source diff, and a structured report with measurements and proposal history.

## Implementation decisions

### Keep the project intact

Focused edits preserve source files, headers, and multi-file build targets. That makes the output reviewable as a diff instead of an unfamiliar reconstruction.

### Separate suggestions from acceptance

The model cannot declare its own rewrite correct. The backend compiles it, compares stdout, stderr, and declared output files, then evaluates performance against the supplied workload.

### Control the measurement

Warmups and repeated runs alternate baseline/candidate execution order. The worker uses paired bootstrap estimates across workload rounds and requires the lower confidence bound to clear the configured improvement threshold. It also rejects material per-workload regressions and baseline workloads shorter than 5 ms. Profiling runs separately from timing so instrumentation overhead does not become the performance result.

### Make execution an explicit boundary

Restricted Docker workers are the default. Trusted local projects can use native execution. Compile-only and benchmark-only modes run without model calls.

## Evaluation

I compared 22 custom benchmarks against a Clang `-O3` baseline on an Apple M4 and evaluated five LLVM programs separately.

<figure class="optimizer-results">
  <figcaption>Mean runtime reduction</figcaption>
  <div><b>22 custom benchmarks</b><strong>66.4%</strong><svg aria-hidden="true"><rect width="66.4%" height="100%"/></svg><span>20 improved · 2 unchanged</span></div>
  <div><b>5 LLVM test-suite programs</b><strong>21.6%</strong><svg aria-hidden="true"><rect width="21.6%" height="100%"/></svg><span>3 improved · 2 unchanged</span></div>
</figure>

<details class="details"><summary>How I calculated the results</summary><p>I summed the median runtimes of each program’s timed workloads, then averaged the percentage reductions across programs. Unchanged programs count as zero. The ≈70% headline rounds the custom suite’s mean to the nearest ten percentage points.</p><p>Both versions use the same build settings. Timings include process startup and program I/O and exclude compilation and fixture preparation.</p></details>

### LLVM subset

I used five pinned programs from LLVM’s `SingleSource/Benchmarks/Shootout-C++` collection with selected inputs and my own harness. The prime sieve improved the most, with a **69.2% runtime reduction**. Matrix multiplication and linked lists also improved, while arrays and heapsort were unchanged. The harness checks source hashes and reference outputs and prevents edits to the benchmark drivers.

<a href="https://github.com/atshah29/Cpp-optimize-assistant/tree/main/benchmarks/llvm" data-umami-event="github_click" data-umami-event-destination="https://github.com/atshah29/Cpp-optimize-assistant/tree/main/benchmarks/llvm" target="_blank" rel="noopener noreferrer">Explore the LLVM subset and evaluation policy ↗</a>

## Validation scope

Matching the supplied outputs is evidence of correct behavior on those workloads, not a proof of equivalence for all inputs. Representative tests and deterministic outputs remain essential.

The app runs locally. Each session has its own temporary database and project files, so users download their results before shutting it down.

Source code for the <a href="https://github.com/atshah29/Cpp-optimize-assistant/tree/main/go-worker" data-umami-event="github_click" data-umami-event-destination="https://github.com/atshah29/Cpp-optimize-assistant/tree/main/go-worker" target="_blank" rel="noopener noreferrer">Go worker</a>, <a href="https://github.com/atshah29/Cpp-optimize-assistant/blob/main/pipeline.py" data-umami-event="github_click" data-umami-event-destination="https://github.com/atshah29/Cpp-optimize-assistant/blob/main/pipeline.py" target="_blank" rel="noopener noreferrer">optimization pipeline</a>, <a href="https://github.com/atshah29/Cpp-optimize-assistant/blob/main/context.py" data-umami-event="github_click" data-umami-event-destination="https://github.com/atshah29/Cpp-optimize-assistant/blob/main/context.py" target="_blank" rel="noopener noreferrer">context selection</a>, and <a href="https://github.com/atshah29/Cpp-optimize-assistant/blob/main/worker.py" data-umami-event="github_click" data-umami-event-destination="https://github.com/atshah29/Cpp-optimize-assistant/blob/main/worker.py" target="_blank" rel="noopener noreferrer">evaluation worker</a>.
