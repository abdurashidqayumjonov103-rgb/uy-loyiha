import { info, order } from '../../server/tolov.js';

export const onRequestGet = ({ request, env }) => info(request, env);
export const onRequestPost = ({ request, env }) => order(request, env);
