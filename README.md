# Unified-RUA: Unifying Multimodal Reasoning and Continuous Trajectory Generation in a Robot-Use Agent

<p align="center">
  <a href="https://altman-conquer.github.io/unified-rua/">Project Page</a> ·
  <a href="https://arxiv.org/abs/2612.16356">arXiv:2612.16356</a> ·
  <a href="https://altman-conquer.github.io/unified-rua/assets/paper/Unified-RUA.pdf">Paper (PDF)</a>
</p>

**Dijia Zhan<sup>1*</sup>, Zhuo Li<sup>2*</sup>, Songhua Yang<sup>3*</sup>, Xuemiao Xu<sup>1†</sup>, Jie Tang<sup>1†</sup>**  
<sup>1</sup>South China University of Technology · <sup>2</sup>The Chinese University of Hong Kong · <sup>3</sup>Wuhan University  
<sub><sup>*</sup>Equal contribution · <sup>†</sup>Corresponding authors</sub>

---

## Overview

**Unified-RUA** brings fast continuous robot control (**System 1**) and deliberate multimodal reasoning & tool use (**System 2**) into a single 4B vision-language model — without external 3D perception/IK pipelines or external action heads.

- **Unified Output Interface**: Keeps the pretrained LM head 100% frozen, partitions a 256-token action sub-vocabulary with complementary logit masking (`0.000%` action-token leakage), and decodes 8-step (`0.40 s` at `20 Hz`) orthogonal Legendre trajectories in one forward pass (`95.0 ms` cruising median latency on a single RTX PRO 6000).
- **Unified Generation Stream**: Uses deterministic first-token greedy routing over a shared prefix KV-cache to switch autonomously between direct `20 Hz` control (`88.3%` of LIBERO chunks) and explicit reasoning / tool calls (`11.7%`).
- **Results**: With offline SFT alone, **Unified-RUA-4B** achieves **95.4%** average success on LIBERO (`2,000` episodes), preserves general VQA & unseen tool calling across `4,933` items, and completes **85.7%** (`36/42`) of unseen interactive tabletop pick-and-place episodes within the `15 s` real-time horizon.

---

## Open-Source Release Plan

We plan to open-source the full codebase, datasets, and model checkpoints in **December 2026**:

| Component | Status | Planned Release | Details |
| :--- | :--- | :--- | :--- |
| **Paper & Project Page** | Released | Available now | [arXiv:2612.16356](https://arxiv.org/abs/2612.16356), [Latest PDF](https://altman-conquer.github.io/unified-rua/assets/paper/Unified-RUA.pdf), and [Interactive Demos](https://altman-conquer.github.io/unified-rua/) |
| **Code** | Planned | **December 2026** | Full training (SFT + anti-shortcut masking), single-GPU inference engine, and evaluation scripts (LIBERO, RoboTwin 2.0, unseen zero-shot tabletop suites) |
| **Data** | Planned | **December 2026** | Trajectory & reasoning/tool data synthesis pipeline, subgoal-alignment mixtures, and zero-shot evaluation benchmarks |
| **Model Checkpoints** | Planned | **December 2026** | Merged `Unified-RUA-4B` checkpoints ready for direct single-GPU deployment |

Watch or star this repository to stay notified as each release lands.

---

## Citation

```bibtex
@article{zhan2026unifiedrua,
  title         = {{Unified-RUA}: Unifying Multimodal Reasoning and
                   Continuous Trajectory Generation in a Robot-Use Agent},
  author        = {Zhan, Dijia and Li, Zhuo and Yang, Songhua
                   and Xu, Xuemiao and Tang, Jie},
  journal       = {arXiv preprint arXiv:2612.16356},
  year          = {2026},
  eprint        = {2612.16356},
  archivePrefix = {arXiv},
  primaryClass  = {cs.RO},
  url           = {https://arxiv.org/abs/2612.16356}
}
```
