import test from 'node:test';
import assert from 'node:assert/strict';
import {valdaBordskort, insamlingslank, vidKort} from '../sidor/lib/bordskort.ts';
import {verkstadensAdress} from '../sidor/lib/workshops.ts';
import type {Docka, Post, Schema} from '../sidor/lib/schemat.ts';

const platser = ['D.C1','D.C2','P2.C1','P7.C1','P7.C2','P7.C7'].map(id => ({
  id, plats: id.split('.')[0].replace('P',''), kort: Number(id.split('.C')[1]), x:0, z:0, vinkel:0,
}));
const docka: Docka = {id:'grund', namn:'Grunddockan', bord:'live', platser};
const post: Post = {docka:'grund',rorelse:'KORT-IN',slag:'lyft',plats:null,text:'',fil:null,oppna:'/dockan/?docka=grund&giv=lyft-grund-kort-in',oppnaOrd:null};

test('kartans kort, inklusive tom uppställning, når editorn oförändrade', () => {
  const schema = {poster:[post]} as Schema;
  for (const [val, väntat] of [[null,'D.C1,D.C2,P7.C1,P7.C2'],['',''],['P7.C7,P7.C7,D.C2,P8.C1','D.C2,P7.C7']] as const) {
    const url = new URL(insamlingslank(schema, 'grund', valdaBordskort(docka,val))!, 'http://localhost');
    const editor = new URL(verkstadensAdress('http://localhost/dockan/editor/',url.searchParams));
    assert.equal(editor.searchParams.get('bordskort'),väntat);
    assert.equal(editor.searchParams.get('giv'),'lyft-grund-kort-in');
  }
  assert.equal(insamlingslank(schema,'viktor',[]),null);
});

test('kortbundna och platsbundna rörelser håller sig till vald plats', () => {
  assert.equal(vidKort({...post,plats:'P7.C2'},'P7.C2'),true);
  assert.equal(vidKort({...post,plats:'P7.C1'},'P7.C2'),false);
  assert.equal(vidKort({...post,spelarplats:'P7'},'P7.C2'),true);
  assert.equal(vidKort({...post,spelarplats:'P2'},'P7.C2'),false);
  assert.equal(vidKort(post,'D.C2'),false);
});
