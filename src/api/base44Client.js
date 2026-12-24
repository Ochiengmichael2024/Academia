import {createClient} from "@base44/sdk"
import {getAppParams} from "@/lib/app-params";

const {appId, token, functionVersion, appBaseUrl} =getAppParams();
export const base44 = creatClient({appId,token: token ?? undefined, functionsVersion, serverUrl:"", appBaseUrl});
