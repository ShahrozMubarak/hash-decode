import test from "node:test";
import assert from "node:assert/strict";
import {publicRouteLabel} from "../lib/public-route-status.ts";
test("status labels use fixed public route names",()=>{assert.equal(publicRouteLabel("/about"),"About");assert.equal(publicRouteLabel("/portfolio/cadillac-showroom"),"Formula One Concept");assert.equal(publicRouteLabel("/portfolio/octo-hive"),"Octo Hive");assert.equal(publicRouteLabel("/portfolio/other-case"),"project");assert.equal(publicRouteLabel("/"),"Home");});
test("status excludes private and malformed paths",()=>{for(const p of [null,"/octo","/admin","/shahroz","/api/inquiries","/portfolio/../octo","//other","/demos/octo-hive-personal/index.html","/blog/user%20data","/about?data=1"])assert.equal(publicRouteLabel(p),null);});
