# Inside a quantum computer

[![CI](https://github.com/QORIENTA/quantum-computer-3d/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/QORIENTA/quantum-computer-3d/actions/workflows/ci.yml) · [Usage terms](LICENSE) · [Support](https://github.com/QORIENTA/.github/blob/main/SUPPORT.md)

Explore a superconducting quantum computer in a 12-part cutaway. Rotate the refrigerator, slide the components apart and isolate a single part to see how it fits into the assembly.

[Open the interactive model in QORIENTA Lab](https://qorienta.com/lab/quantum-computer) · [Download the animated GLB](./quantum-computer.glb)

## Open the viewer offline

Download this repository as a ZIP, extract it, then open **index.html** in a modern browser with JavaScript enabled. Keep the files in the same folder. The viewer draws the model on a 2D canvas and runs without a web server, package installation, WebGL or a network connection. External reading links require internet access.

## Take a short tour

1. Choose **Disassemble** to separate the components. Drag the separation slider to inspect any point along the way.
2. Choose **Top flange** in the component list. Follow the plates down to the **Mixing chamber** and compare the temperature labels.
3. Select **Qubit chip**, then **Isolate component**. Rotate it to inspect the visible circuit pattern.
4. Choose **Show all parts** and **Reassemble** to see how the chip sits inside its enclosure.

## Controls

| Action | Mouse or touch | Keyboard with the model focused |
| --- | --- | --- |
| Rotate | Drag with one pointer | Arrow keys |
| Zoom | Wheel, pinch or use the zoom buttons | `+` or `-` |
| Pan | Shift-drag or move two fingers together | |
| Inspect a part | Click or tap the model, or use the component list | Tab to the list and use the arrow keys |
| Isolate or restore | Use the button below the explanation | `I` |
| Toggle automatic rotation | Auto rotate | Space |
| Reset | Circular reset button | Home |

## Use the 3D asset

Import **quantum-computer.glb** into a glTF 2.0 viewer or 3D editor. Each part has a name and its own translation track. Play the nine-second animation to see the assembled model separate, pause and return to its original position. The file includes geometry, vertex colors and animation data.

## Scope

This model illustrates cooling, control and readout hardware for a superconducting system. The dimensions, arrangement, circuit patterns and temperature labels are educational examples. The model does not execute quantum circuits, predict thermal behavior or provide engineering specifications. The viewer’s **About this model** section includes further reading.

## Run the checks

With Node.js 22 or 24 installed, run the following command in the repository folder.

```sh
node --test
```

The tests exercise the geometry, component picker, camera controls, reset behavior and the animated GLB. They use only built-in Node.js modules.
