import { beforeEach, expect, it, vi } from "vitest";
const state = vi.hoisted(() => ({access:vi.fn(),rows:vi.fn(),execute:vi.fn(),probe:vi.fn()}));
vi.mock("@/utils/environment", () => ({hlsOrigins:["https://cdn.example"]}));
vi.mock("@/database", () => ({getDatabase: () => ({transaction: (fn: (tx: unknown)=>unknown) => fn({execute:state.execute})})}));
vi.mock("@/models/index", () => ({
  rawEnqueueVideoEvent:vi.fn(async () => {}),
  rawCheckVideoAccess:state.access,rawVideoRows:state.rows,
  rawVideoError:(status:number,code:string)=>{throw Object.assign(new Error(code),{status});},
}));
vi.mock("@/utils/hls", async original => ({...await original<typeof import("@/utils/hls")>(),probeHls:state.probe}));
import { rawAttachStudioHls, rawGetStoredHls } from "@/models/video-asset";
const actor={id:"00000000-0000-4000-8000-000000000001",subject:"owner",isAdmin:false};
beforeEach(()=>{vi.clearAllMocks();state.probe.mockResolvedValue(undefined);state.access.mockResolvedValue({version:2,media_asset_id:null});});
it("denies unauthorized changes before reading/probing a URL", async()=>{
  state.access.mockRejectedValueOnce(Object.assign(new Error("denied"),{status:403}));
  await expect(rawAttachStudioHls(actor,actor.id,{version:2,duration:20})).rejects.toMatchObject({status:403});
  expect(state.rows).not.toHaveBeenCalled();expect(state.probe).not.toHaveBeenCalled();
});
it("rejects stale edits and Media replacement before probing", async()=>{
  await expect(rawAttachStudioHls(actor,actor.id,{version:1,duration:20})).rejects.toThrow("version_conflict");
  state.access.mockResolvedValueOnce({version:2,media_asset_id:actor.id});
  await expect(rawAttachStudioHls(actor,actor.id,{version:2,duration:20})).rejects.toThrow("media_source_already_attached");
  expect(state.probe).not.toHaveBeenCalled();
});
it("validates the saved source and rechecks edit rights inside the transaction", async()=>{
  state.rows.mockResolvedValueOnce([{url:"https://cdn.example/a.m3u8"}]).mockResolvedValueOnce([{status:"ready",visibility:"draft",version:3}]);
  const result=await rawAttachStudioHls(actor,actor.id,{version:2,duration:20});
  expect(result.data).toMatchObject({visibility:"draft",status:"ready"});
  expect(state.access).toHaveBeenCalledTimes(2);
  expect(state.probe).toHaveBeenCalledWith("https://cdn.example/a.m3u8");
  expect(state.execute).toHaveBeenCalledTimes(2);
});
it("does not mutate when the source fails validation", async()=>{
  state.probe.mockRejectedValueOnce(new Error("provider detail must not leak"));
  await expect(rawAttachStudioHls(actor,actor.id,{url:"https://cdn.example/a.m3u8",version:2,duration:20})).rejects.toThrow("hls_validation_failed");
  expect(state.execute).not.toHaveBeenCalled();
});
it("revalidates the configured origin when returning stored delivery", async()=>{
  state.rows.mockResolvedValueOnce([{url:"https://untrusted.example/a.m3u8"}]);
  await expect(rawGetStoredHls(actor.id)).rejects.toThrow("hls_origin_not_allowed");
});
