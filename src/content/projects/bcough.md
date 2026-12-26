---
slug: "bcough"
order: 3
title: "BCough: On-Device Cough Detection"
cardTitle: "BCough"
category: "Embedded machine learning"
summary: "Trained a PyTorch CNN and wrote C audio preprocessing for on-device cough detection. INT8 quantization cut weight storage by about 75%."
description: "A wearable sensor picks up vibrations from a cough. Our neural network classifies them on the device in 15–16 ms, using about 20 µJ per inference."
role: "Model development · Quantization · C preprocessing"
context: "NC State research · Co-author"
technology: "PyTorch · Embedded C · MAX78000"
tags: ["PyTorch", "Embedded C", "INT8 quantization", "MAX78000"]
result: "Published research · 15–16 ms inference"
visual: "bcough"
image: "/assets/bcough-hardware.webp"
imageAlt: "BCough bench prototype with sensing and microcontroller hardware"
benchmarkNote: ""
sourceNote: "Research code is private."
links:
  [
    {
      "label": "Read the paper ↗",
      "href": "https://doi.org/10.3390/electronics15091912",
    },
    {
      "label": "Quantization tooling ↗",
      "href": "https://github.com/analogdevicesinc/ai8x-synthesis",
    },
  ]
---

## The research problem

Could a wearable detect coughs from a bone-conduction sensor using only the memory and compute available on a MAX78000 microcontroller?

## My contributions

I trained and evaluated PyTorch CNNs with ai8x-training and wrote the C audio preprocessing pipeline. Working with faculty, I compared models and features across random seeds by running experiments in parallel on Google Cloud VMs.

I used ai8x-synthesis for post-training quantization and device synthesis. Converting FP32 weights to INT8 cut measured weight storage by about **75%**.

<figure><button class="figure-button" data-zoom aria-label="Enlarge: BCough sensing, data collection, model training, and embedded inference overview"><img src="/assets/bcough-overview.webp" alt="BCough sensing, data collection, model training, and embedded inference overview" loading="lazy" width="1200" height="800"></button><figcaption>System overview from Sanap et al., BCough, Electronics (2026). Select image to enlarge.</figcaption></figure>

## CoughNet architecture

CoughNet fits about 57,000 trainable parameters on the accelerator. It fuses convolution with ReLU activation and uses max pooling to shrink the feature maps.

<div class="flow" aria-label="CoughNet architecture"><div><b>01</b><span>Start with one 128 × 128 mel spectrogram.</span></div><div><b>02</b><span>Expand from 16 to 64 channels in convolutional layers 1–3.</span></div><div><b>03</b><span>Reduce to 32 and then 16 channels in layers 4–6.</span></div><div><b>04</b><span>Flatten the 16 × 8 × 8 output into 1,024 features.</span></div><div><b>05</b><span>Classify cough or non-cough with a fully connected layer.</span></div></div>

## Signal processing and deployment

<div class="flow"><div><b>01</b><span>Sample one second of audio at 16 kHz.</span></div><div><b>02</b><span>Convert audio to mel spectrograms.</span></div><div><b>03</b><span>Train and evaluate across participants and seeds.</span></div><div><b>04</b><span>Quantize to 8 bits for the MAX78000.</span></div><div><b>05</b><span>Test C preprocessing and inference together.</span></div></div>

### Choose features that fit

I implemented both one- and three-channel versions. Even two channels (mel and its rate of change) exceeded available memory when preprocessing buffers and CNN inputs had to fit at once.

To stay within the memory budget, the deployed model uses just the 128 × 128 mel channel from the three-channel preprocessing function.

<figure><button class="figure-button" data-zoom aria-label="Enlarge: Waveform, mel spectrogram, delta, and delta-delta feature representations"><img src="/assets/bcough-features.webp" alt="Waveform, mel spectrogram, delta, and delta-delta feature representations explored during development" loading="lazy" width="1200" height="800"></button><figcaption>Audio and candidate features from Sanap et al., BCough (2026). Select image to enlarge.</figcaption></figure>

### Connect preprocessing to inference

I implemented windowing, spectral conversion, and feature formatting in C, then tested the pipeline with the quantized CNN on the device.

<figure><button class="figure-button" data-zoom aria-label="Enlarge: BCough sensor, ESP32S3, and MAX78000 bench hardware"><img src="/assets/bcough-hardware.webp" alt="BCough sensor, ESP32S3, and MAX78000 bench hardware" loading="lazy" width="1200" height="800"></button><figcaption>Bench prototype from Sanap et al., BCough, Electronics (2026). Select image to enlarge.</figcaption></figure>

## Evaluation

<div class="metrics"><div class="metric"><strong>0.80</strong><span>macro F1</span></div><div class="metric"><strong>15–16 ms</strong><span>inference latency</span></div><div class="metric"><strong>≈20 μJ</strong><span>on-chip inference energy</span></div></div>

We evaluated CoughNet on each of five participants in turn, training on the other four. This **leave-one-subject-out** evaluation yielded 0.81 balanced accuracy, 0.74 cough F1, and 0.89 AUC.

<p class="note">These results measure generalization to unseen participants in a small, controlled study. Energy covers on-chip inference only.</p>

## Publication

**BCough: Design and Evaluation of a Bone-Conduction-Embedded AI Platform for On-Device Cough Detection.** Mayur Sanap, Joseph de la Viesca, Aadesh Shah, Sameer Dalal, Jack Twiddy, Michael Daniele, and Edgar Lobaton. _Electronics_, 2026.

<a href="https://doi.org/10.3390/electronics15091912" target="_blank" rel="noopener noreferrer">Read the published paper ↗</a>, including the architecture (§4.1), development pipeline (§4.2), and deployment selection (§6.2).
