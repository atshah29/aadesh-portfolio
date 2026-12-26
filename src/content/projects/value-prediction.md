---
slug: "value-prediction"
order: 1
title: "Hybrid SVP + VTAGE Value Predictor"
cardTitle: "Hybrid Value Predictor"
category: "Computer architecture"
summary: "Designed and integrated a hybrid value predictor into an out-of-order C++ RISC-V simulator, letting dependent instructions execute early."
description: "I designed a 32 KB hybrid predictor for an out-of-order RISC-V simulator. It increased instructions per cycle by about 24% and placed 2nd out of 60 teams."
role: "Predictor design · Pipeline integration · Evaluation"
context: "Graduate architecture project · Jan–Apr 2026"
technology: "C++ · RISC-V · SVP · VTAGE"
tags: ["C++", "RISC-V", "Speculative execution", "SVP + VTAGE"]
result: "2nd of 60 teams · ≈24% higher harmonic-mean IPC"
visual: "predictor"
image: "/assets/value-predictor-preview.webp"
imageAlt: "Hybrid value predictor block diagram with stride and tagged-history tables, prediction queue, provider selection, and retirement training"
benchmarkNote: "Graduate-level competition · 31.97 KB predictor · Baseline without value prediction"
sourceNote: "Source code is private in accordance with course requirements."
links:
  [
    {
      "label": "Project presentation ↓",
      "href": "/assets/value-predictor-slides.pptx",
    },
  ]
---

## Competition outcome

Our two-person team placed **2nd out of 60 teams** in a graduate competition and earned additional recognition for a novel approach. Across **15 benchmarks**, our predictor raised harmonic-mean instructions per cycle (IPC) from 1.66 without prediction to **2.054**.

## My contribution

I designed and implemented the hybrid predictor, integrated it into the C++ RISC-V simulator, and ran the experiments that guided predictor selection, confidence training, and storage allocation.

## Value prediction

A confident prediction lets an instruction use a value while another instruction is still computing it.

The stride value predictor (SVP) learns regular changes in a result. VTAGE uses branch history to predict results that depend on the path through the program.

## Architecture

<figure><button class="figure-button" data-zoom aria-label="Enlarge: Hybrid SVP and VTAGE value predictor architecture"><img src="/assets/value-predictor-architecture.webp" alt="Instruction addresses and branch history feed stride and VTAGE tables; a 256-entry prediction queue connects prediction selection with retirement training and correction" loading="lazy" width="1844" height="853"></button><figcaption>The value-prediction queue (VPQ) tracks in-flight predictions for training and recovery. Select image to enlarge.</figcaption></figure>

SVP combines the last retired value, the stride, and the number of in-flight instances of the instruction. VTAGE looks up tagged entries across tables with different history lengths. Only conditional branches contribute to that history.

## Pipeline integration

Follow an instruction through the pipeline to see where the simulator predicts a result, makes it available, and checks it.

<div class="stepper"><div class="mini-label" style="margin-bottom:15px">Full pipeline and recovery</div><div class="step-tabs pipeline-tabs" role="group" aria-label="Instruction stages and recovery"><button data-step="0" aria-pressed="false" aria-controls="pipeline-detail">1. Fetch</button><button data-step="1" aria-pressed="false" aria-controls="pipeline-detail">2. Decode</button><button data-step="2" aria-pressed="false" aria-controls="pipeline-detail">3. Rename 1</button><button data-step="3" aria-pressed="true" aria-controls="pipeline-detail">4. Rename 2</button><button data-step="4" aria-pressed="false" aria-controls="pipeline-detail">5. Dispatch</button><button data-step="5" aria-pressed="false" aria-controls="pipeline-detail">6. Schedule</button><button data-step="6" aria-pressed="false" aria-controls="pipeline-detail">7. Register read</button><button data-step="7" aria-pressed="false" aria-controls="pipeline-detail">8. Execute</button><button data-step="8" aria-pressed="false" aria-controls="pipeline-detail">9. Writeback</button><button data-step="9" aria-pressed="false" aria-controls="pipeline-detail">10. Retire</button><button data-step="10" aria-pressed="false" aria-controls="pipeline-detail">Recovery</button></div><div id="pipeline-detail" aria-live="polite"><h3 id="step-title">Rename 2: predict and checkpoint</h3><p id="step-body">I integrated stride and tagged-history lookup with register renaming, provider selection, and in-flight prediction tracking. Branch checkpoints capture speculative history and the prediction-queue position so later recovery can undo wrong-path work.</p></div></div>

I checkpointed the prediction queue’s tail index and wrap bit alongside branch history. On a wrong branch, the simulator walks back to that exact checkpoint, undoing stride counts for discarded instructions while preserving older predictions.

## Predictor design changes

I made three changes to help the predictors share a 32 KB budget.

- **Prediction priority.** Fully confident VTAGE predictions take priority. Otherwise, a confident stride prediction can supply the result.
- **Allocation veto.** I kept SVP’s alternate prediction alongside VTAGE’s. A correct alternate blocks a new VTAGE allocation, saving space for patterns that need branch history.
- **Collision protection.** When a fully confident VTAGE prediction is correct, I prevent that instruction from evicting another instruction’s stride entry at the same index.

## Confidence and table management

### Train by instruction type

After a correct VTAGE prediction, the chance of increasing confidence is 1 in 2 for loads and floating-point operations and 1 in 8 for arithmetic and logic (ALU) operations.

A wrong ALU prediction resets confidence. Loads and floating-point operations take a smaller penalty so recurring patterns can regain confidence sooner.

### Allocate where context helps

Each VTAGE entry has a usefulness counter that rewards correct predictions the alternate missed. A global counter tracks allocation pressure and periodically ages these scores so new patterns can replace stale ones.

I limited ALU allocation to a 1 in 16 chance, giving loads and floating-point operations priority.

### Retain a 256-entry queue

Expanding the VPQ from 256 to 300 entries barely improved IPC. Keeping 256 left more of the 32 KB budget for VTAGE.

## Performance and storage

<div class="metrics"><div class="metric"><strong>≈24%</strong><span>higher harmonic-mean IPC</span></div><div class="metric"><strong>2.054</strong><span>final harmonic-mean IPC</span></div><div class="metric"><strong>31.97 KB</strong><span>storage · 32 KB budget</span></div></div>

<figure class="bar-chart" aria-label="Harmonic-mean IPC: baseline without value prediction 1.66; final hybrid 2.054. Bars start at zero."><div class="eyebrow">Harmonic-mean instructions per cycle · bars start at zero</div><div class="bar-row">Baseline (without value prediction)<div style="width:75.45%">1.660</div></div><div class="bar-row">Final SVP + VTAGE<div style="width:93.36%">2.054</div></div><figcaption>Harmonic mean across all 15 benchmarks.</figcaption></figure>

The stride-only predictor reached 2.02 harmonic-mean IPC. The hybrid improved on that by about **1.7%**.

### Benchmark examples

Two workloads from the <a href="https://www.spec.org/cpu2006/CINT2006/" target="_blank" rel="noopener noreferrer">SPEC CPU2006 integer benchmark suite</a> show how the gains varied.

- <a href="https://www.spec.org/cpu2006/Docs/400.perlbench.html" target="_blank" rel="noopener noreferrer">400.perlbench</a> (Perl interpreter) rose from 5.01 to 5.63 IPC (+12.4%).
- <a href="https://www.spec.org/cpu2006/Docs/429.mcf.html" target="_blank" rel="noopener noreferrer">429.mcf</a> (vehicle scheduling) rose from 0.82 to 1.67 IPC (+104%).

### Final configuration

- **SVP** uses 1,024 entries, 10-bit tags, and a confidence ceiling of 47.
- **VTAGE** uses five 256-entry tables, 11-bit tags, histories of 3 to 54 conditional branches, and a confidence ceiling of 63.
- **VPQ** holds 256 in-flight predictions.
- **Total storage** is 31.97 KB of the 32 KB budget.

## Design tradeoff

Every wrong prediction forces the simulator to discard younger speculative work. I tuned the confidence thresholds to balance that recovery cost against the time saved by starting dependent instructions early.
