import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import model from "./cryostat.js";

const {parts, buildModel, startView, makeRenderer} = model;
const meshes = buildModel();
const read = path => readFileSync(new URL(path, import.meta.url));

test("the viewer references only local resources and its controls exist", () => {
  const page = read("./index.html").toString();
  const ids = [...page.matchAll(/ id="([^"]+)"/g)].map(m => m[1]);
  assert.equal(new Set(ids).size, ids.length);
  for (const [,id] of read("./viewer.js").toString().matchAll(/find\("([^"]+)"\)/g)) {
    assert.ok(ids.includes(id), "Missing control " + id);
  }
  const resources = [...page.matchAll(/(?:src|href)="([^"]+)"/g)].map(m => m[1]);
  for (const url of resources) {
    if (url === "https://qorienta.com/lab/quantum-computer") continue;
    assert.match(url, /^\.\/[a-z.-]+$/);
    assert.ok(read(url).length > 0);
  }
});

test("the twelve labeled components contain valid indexed triangles and unit normals", () => {
  assert.equal(parts.length,12);
  assert.equal(new Set(parts.map(p => p.id)).size,12);
  assert.deepEqual(meshes.map(m => m.id),parts.map(p => p.id));
  for (const [i,mesh] of meshes.entries()) {
    const {positions,colors,normals,indices,offset} = mesh;
    const part = parts[i];
    assert.ok(part.name && part.tag && part.description && part.detail);
    assert.ok(positions.length && positions.length % 3 === 0 && positions.every(Number.isFinite));
    assert.equal(colors.length,positions.length);
    assert.equal(normals.length,positions.length);
    assert.ok(colors.every(c => c >= 0 && c <= 1));
    assert.ok(indices.length && indices.length % 3 === 0 && indices.every(index => index < positions.length / 3));
    assert.ok(offset.every(Number.isFinite) && Math.hypot(...offset)>0);
    for (let j=0; j<normals.length; j+=3) {
      const length = Math.hypot(normals[j],normals[j+1],normals[j+2]);
      assert.ok(Math.abs(length - 1)<1e-4);
    }
  }
});

test("the renderer picks the visible geometry in every isolated view", () => {
  const renderer = makeRenderer();
  const width=192, height=240;
  const pixels = new Uint8ClampedArray(width*height*4);
  for (let selected=0;selected<parts.length;selected++) {
    const point = renderer.render({...startView, selected, isolated:true},width,height,pixels);
    assert.ok(Number.isFinite(point.x) && Number.isFinite(point.y));
    let i = 0;
    while (i < width*height && pixels[4*i+3] === 0) i++;
    assert.ok(i < width*height);
    assert.equal(renderer.pick((i%width)/width,Math.floor(i/width)/height),selected);
    assert.equal(renderer.pick(0,0),-1);
  }
});

test("rotation, zoom and separation alter the image, and reset exactly reproduces it", () => {
  const renderer=makeRenderer();
  function image(options) {
    const pixels=new Uint8ClampedArray(256*256*4);
    renderer.render({...startView,...options},256,256,pixels);
    return Buffer.from(pixels);
  }
  const original=image({});
  for (const view of [{yaw:1.4},{pitch:.78},{zoom:1.5},{spread:1},{isolated:true,selected:11}]) {
    assert.ok(!original.equals(image(view)));
  }
  assert.ok(original.equals(image({})));
});

test("the downloadable GLB matches the assembly and animates every part back to its origin", () => {
  const file=read("./quantum-computer.glb");
  assert.equal(file.toString("ascii",0,4),"glTF");
  assert.equal(file.readUInt32LE(4),2);
  assert.equal(file.readUInt32LE(8),file.length);
  const next=20+file.readUInt32LE(12);
  assert.equal(file.toString("ascii",16,20),"JSON");
  const doc=JSON.parse(file.toString("utf8",20,next));
  assert.equal(file.toString("ascii",next+4,next+8),"BIN\0");
  assert.equal(file.readUInt32LE(next),file.length-next-8);
  assert.equal(doc.nodes.length,parts.length);
  assert.deepEqual(doc.nodes.map(n=>n.name),parts.map(p=>p.name));
  const animation=doc.animations[0];
  assert.equal(animation.channels.length,12);
  assert.equal(new Set(animation.channels.map(c=>c.target.node)).size,12);
  function floats(id,n) {
    const a=doc.accessors[id],view=doc.bufferViews[a.bufferView];
    assert.equal(a.componentType,5126);
    assert.equal(a.type,n===3 ? "VEC3" : "SCALAR");
    assert.equal(a.count*n*4,view.byteLength);
    const start=next+8+view.byteOffset;
    return Array.from({length:a.count*n},(_,i)=>file.readFloatLE(start+i*4));
  }
  for (const {target,sampler} of animation.channels) {
    const node=doc.nodes[target.node], mesh=meshes[target.node];
    assert.equal(node.extras.id,mesh.id);
    const primitive=doc.meshes[node.mesh].primitives[0];
    const xyz=floats(primitive.attributes.POSITION,3);
    assert.equal(xyz.length,mesh.positions.length);
    assert.ok(xyz.every((v,i)=>Math.abs(v-mesh.positions[i])<1e-5));
    assert.equal(target.path,"translation");
    const track=animation.samplers[sampler];
    const times=floats(track.input,1),values=floats(track.output,3);
    assert.ok(times.every((v,i)=>i===0 || v>times[i-1]));
    assert.equal(times.length*3,values.length);
    assert.deepEqual(values.slice(0,3),[0,0,0]);
    assert.deepEqual(values.slice(-3),[0,0,0]);
    const peaks=times.filter((_,i)=>mesh.offset.every((v,j)=>Math.abs(values[i*3+j]-v)<1e-5));
    assert.ok(peaks.length>=2 && peaks.at(-1)>peaks[0]);
  }
});
