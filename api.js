const { handleApiRequest } = require('../../backend/core');

let connectLambda = null;
try {
  connectLambda = require('@netlify/blobs').connectLambda;
} catch (e) {
  connectLambda = null;
}

exports.handler = async function (event, context) {
  if (typeof connectLambda === 'function') {
    try {
      connectLambda(event);
    } catch (e) {
      // Ignore if not running inside Lambda Blobs context
    }
  }

  const res = await handleApiRequest({
    method: event.httpMethod,
    path: event.path,
    query: event.queryStringParameters || {},
    headers: event.headers || {},
    body: event.body || ''
  });

  return {
    statusCode: res.status,
    headers: res.headers,
    body: res.status === 204 ? '' : JSON.stringify(res.body)
  };
};
