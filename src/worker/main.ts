import { serve, type Bindings } from "./index";
import { card } from "./card";
const worker = {
  fetch: (request: Request, env: Bindings) => serve(request, env, card),
};
export default worker;
