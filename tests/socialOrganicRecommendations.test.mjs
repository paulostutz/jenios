import test from 'node:test';
import assert from 'node:assert/strict';
import {organicFeedSignals,organicWatchRatio,rankOrganicFeed} from '../lib/social/feed-view.mjs';
import {createSessionFence} from '../lib/social/session-fence.mjs';

const posts=[
 {id:'news',authorId:'one',organicRecommendation:true,texto:'viagens'},
 {id:'sponsored',authorId:'brand',organicRecommendation:false,curtido:true,texto:'culinária'},
 {id:'sport',authorId:'two',organicRecommendation:true,texto:'esportes'},
 {id:'tech',authorId:'three',organicRecommendation:true,texto:'tecnologia',curtido:true},
 {id:'read',authorId:'four',organicRecommendation:true,texto:'tecnologia'},
];

test('reorders organic suggestions without moving or learning from sponsorships',()=>{
 const ranked=rankOrganicFeed(posts);
 assert.equal(ranked[0].id,'tech');
 assert.equal(ranked[1].id,'sponsored');
 assert.deepEqual(rankOrganicFeed(posts.map(p=>p.id==='sponsored'?{...p,curtido:false}:p)).map(p=>p.id),ranked.map(p=>p.id));
 assert.equal(new Set(ranked.map(p=>p.id)).size,posts.length);
});
test('chronological option, dismissal and restoration preserve eligible cards',()=>{
 const hidden=new Map([['sport',organicFeedSignals(posts[2])],['sponsored',['culinaria']]]);
 assert.deepEqual(rankOrganicFeed(posts,hidden,false).map(p=>p.id),['news','sponsored','tech','read']);
 assert.deepEqual(rankOrganicFeed(posts,new Map(),false),posts);
});
test('watch ratio clamps overlapping intervals, rejects invalid media state',()=>{
 const played={length:2,start:i=>[0,3][i],end:i=>[5,8][i]};
 assert.equal(organicWatchRatio(played,10),0.8);
 assert.equal(organicWatchRatio(played,0),0);
 assert.equal(organicWatchRatio({length:1,start(){throw Error();}},10),0);
});
test('session change invalidates queued feedback for the previous account',()=>{
 const fence=createSessionFence();
 const previous=fence.change('first');
 fence.change('second');
 assert.equal(fence.current(previous),false);
 assert.equal(fence.capture().owner,'second');
});
