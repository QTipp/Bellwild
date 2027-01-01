import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Level, floorAt } from '../src/sim/level.ts';
import { ROOMS } from '../src/sim/routes.ts';

const paths: Record<string,number[][]> = {
  quay:[[11.3,25.4],[11.3,30.7],[14,30.7],[14,28]],
  orchard1:[[16,36],[20,36],[20,29.5],[17,29.5]],
  orchard2:[[13,34.4],[18,34.4],[18,27.6],[13,27.6]],
  sluice1:[[9,20.4],[15.5,20.4],[15.5,12]],
  casting1:[[18,20],[21.8,20],[21.8,11]],
  stacks1:[[12,16.6],[16,16.6],[16,11]],
  dawn2a:[[13.5,25.6],[14.5,25.6],[19.6,20],[19.6,13]],
  dawn2b:[[10,23],[23.4,23],[23.4,19]],
  dawn1a:[[13,23.5],[20,18.5],[20,14]]
};

test('new crossings have clearance for the hero along their length',()=>{
  for(const [id,points] of Object.entries(paths)){
    const level=new Level(ROOMS[id]);
    for(let i=1;i<points.length;i++){
      const [a,b]=points[i-1], [c,d]=points[i];
      for(let j=0;j<=100;j++){
        const x=a+(c-a)*j/100, z=b+(d-b)*j/100;
        assert.ok(level.dist(x,z)>=.4,id+' at '+x+', '+z);
      }
    }
  }
});
test('engraved dials stay on solid floors',()=>{
  for(const d of Object.values(ROOMS))for(const [x,z,r] of d.dress?.dials??[]){
    for(let j=0;j<260;j++){
      const a=Math.PI*j/130;
      assert.ok(floorAt(d,x+r*Math.cos(a),z+r*Math.sin(a)),d.id+' dial at '+x+', '+z);
    }
  }
});
