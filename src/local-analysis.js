#!/usr/bin/env node

const fs = require('fs');
const path = require('path');

const graphqlApi = 'https://sportygroup.latticehq.com/graphql';
const day = 24 * 60 * 60 * 1000;
const initScores = {
  totalResponse: 0,
  stronglyDisagree: 0,
  disagree: 0,
  neutral: 0,
  agree: 0,
  stronglyAgree: 0,
};

const state = {
  managers: [],
  teams: [],
  customTeamId: '',
  question: {},
};
const runtime = {
  logFile: '',
  checkpointFile: '',
  graphqlHeaders: null,
  tokenRefresh: null,
};

const MANAGER_QUERY = 'query ManagerFiltersFetchComponentQuery(\n  $first: Int\n  $after: String\n  $searchQuery: String\n) {\n  viewer {\n    company {\n      ...ManagerFiltersFetchComponent_company_2Sak8L\n      id\n    }\n    id\n  }\n}\n\nfragment Avatar_user on User {\n  name\n  email\n  title\n  pronouns\n  status\n  avatarUrl\n  avatarFileName\n  avatarCropValues {\n    x\n    y\n    z\n  }\n  colorScheme {\n    userColor\n    id\n  }\n}\n\nfragment ManagerFiltersFetchComponent_company_2Sak8L on Company {\n  managers(first: $first, after: $after, query: $searchQuery) {\n    pageInfo {\n      hasNextPage\n      endCursor\n    }\n    edges {\n      node {\n        name\n        title\n        entityId\n        id\n        ...Avatar_user\n        __typename\n      }\n      cursor\n    }\n  }\n  id\n}\n';
const MANAGER_PAGINATION_QUERY = 'query ManagerFiltersFetchPaginationQuery(\n  $after: String\n  $first: Int = 20\n  $searchQuery: String\n  $id: ID!\n) {\n  node(id: $id) {\n    __typename\n    ...ManagerFiltersFetchComponent_company_2Sak8L\n    id\n  }\n}\n\nfragment Avatar_user on User {\n  name\n  email\n  title\n  pronouns\n  status\n  avatarUrl\n  avatarFileName\n  avatarCropValues {\n    x\n    y\n    z\n  }\n  colorScheme {\n    userColor\n    id\n  }\n}\n\nfragment ManagerFiltersFetchComponent_company_2Sak8L on Company {\n  managers(first: $first, after: $after, query: $searchQuery) {\n    pageInfo {\n      hasNextPage\n      endCursor\n    }\n    edges {\n      node {\n        name\n        title\n        entityId\n        id\n        ...Avatar_user\n        __typename\n      }\n      cursor\n    }\n  }\n  id\n}\n';
const TEAM_QUERY = 'query CustomFieldFiltersV2Query(\n  $fieldEntityIds: [EntityId]\n  $active: Boolean\n  $restrictToAllEmployeesView: Boolean\n  $selectOptionsActive: String = "active_only"\n) {\n  viewer {\n    company {\n      hasPurchasedHRIS\n      filterableEmployeeFields(sourceType: custom, fieldEntityIds: $fieldEntityIds, active: $active, restrictToAllEmployeesView: $restrictToAllEmployeesView) {\n        __typename\n        ... on BooleanField {\n          __typename\n          entityId\n          defaultField\n          name\n          category {\n            label\n            id\n          }\n        }\n        ... on DateField {\n          __typename\n          entityId\n          defaultField\n          name\n          category {\n            label\n            id\n          }\n        }\n        ... on EmailField {\n          __typename\n          entityId\n          defaultField\n          name\n          category {\n            label\n            id\n          }\n        }\n        ... on MultiSelectField {\n          __typename\n          entityId\n          defaultField\n          name\n          category {\n            label\n            id\n          }\n          selectOptions(active: $selectOptionsActive) {\n            name\n            entityId\n            defaultKey\n            id\n          }\n        }\n        ... on MultipleChoiceField {\n          __typename\n          entityId\n          defaultField\n          name\n          category {\n            label\n            id\n          }\n          selectOptions(active: $selectOptionsActive) {\n            name\n            entityId\n            defaultKey\n            id\n          }\n        }\n        ... on NumberField {\n          __typename\n          entityId\n          defaultField\n          name\n          category {\n            label\n            id\n          }\n          ranges {\n            entityId\n            minValue\n            maxValue\n            id\n          }\n        }\n        ... on PercentageField {\n          __typename\n          entityId\n          defaultField\n          name\n          category {\n            label\n            id\n          }\n        }\n        ... on ShortTextField {\n          __typename\n          entityId\n          defaultField\n          name\n          category {\n            label\n            id\n          }\n        }\n        ... on SensitiveShortTextField {\n          __typename\n          entityId\n          defaultField\n          name\n          category {\n            label\n            id\n          }\n        }\n        ... on LongTextField {\n          __typename\n          entityId\n          defaultField\n          name\n          category {\n            label\n            id\n          }\n        }\n        ... on RelationshipField {\n          __typename\n          entityId\n          defaultField\n          name\n          category {\n            label\n            id\n          }\n        }\n        ... on Node {\n          __isNode: __typename\n          id\n        }\n      }\n      id\n    }\n    id\n  }\n}\n';
const QUESTIONS_QUERY = 'query PulseResultsTableQuery(\n  $dateRange: DateRange\n  $previousDateRange: DateRange\n  $defaultGroupByProp: String!\n  $ages: [YearRangeFilterInput!]\n  $tenures: [YearRangeFilterInput!]\n  $genders: [Gender!]\n  $managerEntityIds: [EntityId!]\n  $departmentEntityIds: [EntityId!]\n  $customFields: [PulseAnalyticsCustomFieldFilterInput!]\n  $ratingQuestionsByReviewCycle: [RatingQuestionByReviewCycleFilterInput!]\n  $themeEntityId: EntityId\n  $questionEntityId: EntityId\n  $first: Int\n  $after: String\n  $last: Int\n  $before: String\n  $orderBy: PulseAnalyticsResultsTableOrderBy\n  $orderDirection: OrderDirection\n  $pulseSharingEntityId: EntityId\n  $isCompareWithPrevious: Boolean!\n) {\n  viewer {\n    company {\n      pulseAnalytics: findPulseAnalytics(pulseSharingEntityId: $pulseSharingEntityId) {\n        __typename\n        resultsTableData(dateRange: $dateRange, previousDateRange: $previousDateRange, defaultGroupByProp: $defaultGroupByProp, ages: $ages, tenures: $tenures, genders: $genders, managerEntityIds: $managerEntityIds, departmentEntityIds: $departmentEntityIds, customFields: $customFields, ratingQuestionsByReviewCycle: $ratingQuestionsByReviewCycle, themeEntityId: $themeEntityId, questionEntityId: $questionEntityId, orderBy: $orderBy, orderDirection: $orderDirection, first: $first, last: $last, after: $after, before: $before) {\n          pageInfo {\n            startCursor\n            endCursor\n          }\n          total\n          edges {\n            cursor\n            node {\n              id\n              entityId\n              label\n              submittedCount\n              employeeCount\n              score\n              trendData\n              scoreDelta @include(if: $isCompareWithPrevious) {\n                value\n                magnitude\n                percent\n              }\n              questionState\n            }\n          }\n        }\n      }\n      id\n    }\n    id\n  }\n}\n';
const SCORE_QUERY = 'query PulseResultsCommentsQuery(\n  $dateRange: DateRange\n  $ages: [YearRangeFilterInput!]\n  $tenures: [YearRangeFilterInput!]\n  $genders: [Gender!]\n  $managerEntityIds: [EntityId!]\n  $departmentEntityIds: [EntityId!]\n  $customFields: [PulseAnalyticsCustomFieldFilterInput!]\n  $ratingQuestionsByReviewCycle: [RatingQuestionByReviewCycleFilterInput!]\n  $themeEntityId: EntityId\n  $questionEntityId: EntityId\n  $pulseSharingEntityId: EntityId\n) {\n  viewer {\n    isImpersonation\n    company {\n      histogramPulseSettings: pulseSettings {\n        ...PulseResultsCommentsHistogram__pulseSettings\n        id\n      }\n      pulseSettings {\n        commentRepliesEnabled\n        id\n      }\n      pulseAnalytics: findPulseAnalytics(pulseSharingEntityId: $pulseSharingEntityId) {\n        __typename\n        submittedResponsesCount(dateRange: $dateRange, ages: $ages, tenures: $tenures, genders: $genders, managerEntityIds: $managerEntityIds, departmentEntityIds: $departmentEntityIds, customFields: $customFields, ratingQuestionsByReviewCycle: $ratingQuestionsByReviewCycle, themeEntityId: $themeEntityId, questionEntityId: $questionEntityId)\n        histogramScoreBreakdown: scoreBreakdown(dateRange: $dateRange, ages: $ages, tenures: $tenures, genders: $genders, managerEntityIds: $managerEntityIds, departmentEntityIds: $departmentEntityIds, customFields: $customFields, ratingQuestionsByReviewCycle: $ratingQuestionsByReviewCycle, themeEntityId: $themeEntityId, questionEntityId: $questionEntityId) {\n          ...PulseResultsCommentsHistogram___scoreBreakdownType\n        }\n        scoreBreakdown(dateRange: $dateRange, ages: $ages, tenures: $tenures, genders: $genders, managerEntityIds: $managerEntityIds, departmentEntityIds: $departmentEntityIds, customFields: $customFields, ratingQuestionsByReviewCycle: $ratingQuestionsByReviewCycle, themeEntityId: $themeEntityId, questionEntityId: $questionEntityId) {\n          ...ResponseOpinionScoreFilterSelector_breakdown\n          hasSufficientResponses\n          stronglyDisagree {\n            commentsCount\n            submittedResponsesCount\n            submittedResponsesPercentage\n          }\n          disagree {\n            commentsCount\n            submittedResponsesCount\n            submittedResponsesPercentage\n          }\n          neutral {\n            commentsCount\n            submittedResponsesCount\n            submittedResponsesPercentage\n          }\n          agree {\n            commentsCount\n            submittedResponsesCount\n            submittedResponsesPercentage\n          }\n          stronglyAgree {\n            commentsCount\n            submittedResponsesCount\n            submittedResponsesPercentage\n          }\n        }\n      }\n      id\n    }\n    id\n  }\n}\n\nfragment PulseResultsCommentsHistogram___scoreBreakdownType on PulseAnalyticsScoreBreakdown {\n  positivePercentage\n  neutralPercentage\n  negativePercentage\n  stronglyDisagree {\n    submittedResponsesCount\n    commentsCount\n    submittedResponsesPercentage\n  }\n  disagree {\n    submittedResponsesCount\n    commentsCount\n    submittedResponsesPercentage\n  }\n  neutral {\n    submittedResponsesCount\n    commentsCount\n    submittedResponsesPercentage\n  }\n  agree {\n    submittedResponsesCount\n    commentsCount\n    submittedResponsesPercentage\n  }\n  stronglyAgree {\n    submittedResponsesCount\n    commentsCount\n    submittedResponsesPercentage\n  }\n}\n\nfragment PulseResultsCommentsHistogram__pulseSettings on PulseSetting {\n  commentRepliesEnabled\n}\n\nfragment ResponseOpinionScoreFilterSelector_breakdown on PulseAnalyticsScoreBreakdown {\n  stronglyDisagree {\n    submittedResponsesPercentage\n  }\n  disagree {\n    submittedResponsesPercentage\n  }\n  neutral {\n    submittedResponsesPercentage\n  }\n  agree {\n    submittedResponsesPercentage\n  }\n  stronglyAgree {\n    submittedResponsesPercentage\n  }\n}\n';

function parseArgs(argv) {
  const args = {};
  for (let i = 0; i < argv.length; i++) {
    const key = argv[i];
    if (!key.startsWith('--')) continue;
    const value = argv[i + 1];
    if (!value || value.startsWith('--')) {
      args[key.slice(2)] = true;
      continue;
    }
    args[key.slice(2)] = value;
    i++;
  }
  return args;
}

function normalizeDate(value) {
  if (!value) return '';
  return value.includes('T') ? value.slice(0, value.indexOf('T')) : value;
}

function parseCurlCommand(command) {
  if (!command || typeof command !== 'string') return { headers: {}, url: '', method: '', body: '' };
  const normalized = command.replace(/\\\n/g, ' ').replace(/\s+/g, ' ');
  const headers = {};
  let url = '';
  let method = '';
  let body = '';

  const headerRegex = /(?:^|\s)(?:-H|--header)\s+(?:"([^"]*)"|'([^']*)')/g;
  let headerMatch = null;
  while ((headerMatch = headerRegex.exec(normalized)) !== null) {
    const raw = headerMatch[1] || headerMatch[2] || '';
    const idx = raw.indexOf(':');
    if (idx <= 0) continue;
    const key = raw.slice(0, idx).trim().toLowerCase();
    const value = raw.slice(idx + 1).trim();
    headers[key] = value;
  }

  const cookieRegex = /(?:^|\s)(?:-b|--cookie)\s+(?:"([^"]*)"|'([^']*)'|([^\s]+))/;
  const cookieMatch = normalized.match(cookieRegex);
  if (cookieMatch) {
    headers.cookie = cookieMatch[1] || cookieMatch[2] || cookieMatch[3] || '';
  }

  const urlRegex = /(https?:\/\/[^\s'"]+)/;
  const urlMatch = normalized.match(urlRegex);
  if (urlMatch) url = urlMatch[1];

  const methodRegex = /(?:^|\s)(?:-X|--request)\s+(?:"([^"]*)"|'([^']*)'|([^\s]+))/;
  const methodMatch = normalized.match(methodRegex);
  if (methodMatch) {
    method = (methodMatch[1] || methodMatch[2] || methodMatch[3] || '').trim().toUpperCase();
  }

  const dataRegex = /(?:^|\s)(?:--data-raw|--data|--data-binary)\s+(?:(?:\$?'([^']*)')|"([^"]*)"|([^\s]+))/;
  const dataMatch = normalized.match(dataRegex);
  if (dataMatch) {
    body = dataMatch[1] || dataMatch[2] || dataMatch[3] || '';
  }

  return { headers, url, method, body };
}

function extractDatesFromCurlCommand(command, parsed) {
  const fallback = { start: '', end: '' };

  const referer = parsed.headers.referer || '';
  if (referer) {
    try {
      const refererUrl = new URL(referer);
      const start = normalizeDate(refererUrl.searchParams.get('start') || '');
      const end = normalizeDate(refererUrl.searchParams.get('end') || '');
      if (start && end) return { start, end };
    } catch (_error) {
    }
  }

  if (parsed.url) {
    try {
      const url = new URL(parsed.url);
      const start = normalizeDate(url.searchParams.get('start') || '');
      const end = normalizeDate(url.searchParams.get('end') || '');
      if (start && end) return { start, end };
    } catch (_error) {
    }
  }

  const dateRangeRegex = /"dateRange"\s*:\s*\{\s*"start"\s*:\s*"([^"]+)"\s*,\s*"end"\s*:\s*"([^"]+)"/;
  const match = command.match(dateRangeRegex);
  if (match) {
    return {
      start: normalizeDate(match[1]),
      end: normalizeDate(match[2]),
    };
  }

  return fallback;
}

function dateRange(start, end) {
  return Date.parse(end) - Date.parse(start);
}

function anotherDay(targetDay, offset) {
  const date = new Date(Date.parse(targetDay) + offset);
  return date.toISOString().split('T')[0];
}

function delay(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function logProgress(message, level = 'INFO') {
  const line = `[${new Date().toISOString()}] [${level}] ${message}`;
  console.log(line);
  if (runtime.logFile) {
    fs.appendFileSync(runtime.logFile, `${line}\n`, 'utf8');
  }
}

function logError(error, scope = 'runtime') {
  const message = error instanceof Error ? `${error.message}\n${error.stack || ''}` : String(error);
  logProgress(`[${scope}] ${message}`, 'ERROR');
}

function logDetail(message) {
  if (!runtime.logFile) return;
  const line = `[${new Date().toISOString()}] [DEBUG] ${message}`;
  fs.appendFileSync(runtime.logFile, `${line}\n`, 'utf8');
}

function saveJson(filePath, value) {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, JSON.stringify(value, null, 2), 'utf8');
}

function parseJsonFile(filePath) {
  if (!fs.existsSync(filePath)) return null;
  try {
    return JSON.parse(fs.readFileSync(filePath, 'utf8'));
  } catch (error) {
    throw new Error(`Invalid JSON file: ${filePath} (${error.message})`);
  }
}

function restoreState(snapshot) {
  if (!snapshot) return;
  state.managers = Array.isArray(snapshot.managers) ? snapshot.managers : [];
  state.teams = Array.isArray(snapshot.teams) ? snapshot.teams : [];
  state.customTeamId = snapshot.customTeamId || '';
  state.question = snapshot.question || {};
}

function parseCookieString(cookieString) {
  const jar = {};
  if (!cookieString) return jar;
  cookieString.split(';').forEach((part) => {
    const trimmed = part.trim();
    if (!trimmed) return;
    const idx = trimmed.indexOf('=');
    if (idx <= 0) return;
    const key = trimmed.slice(0, idx).trim();
    const value = trimmed.slice(idx + 1).trim();
    jar[key] = value;
  });
  return jar;
}

function stringifyCookieJar(jar) {
  return Object.entries(jar).map(([key, value]) => `${key}=${value}`).join('; ');
}

function mergeCookieStrings(baseCookie, setCookieEntries) {
  const jar = parseCookieString(baseCookie);
  setCookieEntries.forEach((entry) => {
    const firstPart = entry.split(';')[0]?.trim();
    if (!firstPart) return;
    const idx = firstPart.indexOf('=');
    if (idx <= 0) return;
    const key = firstPart.slice(0, idx).trim();
    const value = firstPart.slice(idx + 1).trim();
    jar[key] = value;
  });
  return stringifyCookieJar(jar);
}

function readSetCookieHeaders(response) {
  if (response.headers && typeof response.headers.getSetCookie === 'function') {
    return response.headers.getSetCookie();
  }
  const raw = response.headers?.get('set-cookie');
  if (!raw) return [];
  return raw.split(/,(?=\s*[A-Za-z0-9_\-]+=)/g).map((v) => v.trim()).filter(Boolean);
}

async function refreshAuthToken() {
  if (!runtime.tokenRefresh || !runtime.tokenRefresh.url) return false;

  const refreshHeaders = {
    ...(runtime.tokenRefresh.headers || {}),
  };
  if (runtime.graphqlHeaders?.cookie) {
    refreshHeaders.cookie = runtime.graphqlHeaders.cookie;
  }

  logProgress(`Refreshing token via ${runtime.tokenRefresh.url} ...`);
  const response = await fetch(runtime.tokenRefresh.url, {
    method: runtime.tokenRefresh.method || 'POST',
    headers: refreshHeaders,
    body: runtime.tokenRefresh.body || undefined,
  });

  const responseText = await response.text();
  if (!response.ok) {
    throw new Error(`Token refresh failed: HTTP ${response.status} ${response.statusText} - ${responseText.slice(0, 300)}`);
  }

  const setCookies = readSetCookieHeaders(response);
  if (setCookies.length > 0 && runtime.graphqlHeaders) {
    runtime.graphqlHeaders.cookie = mergeCookieStrings(runtime.graphqlHeaders.cookie || '', setCookies);
    logProgress(`Token refresh succeeded (set-cookie updated: ${setCookies.length})`);
  } else {
    logProgress('Token refresh succeeded (no set-cookie returned, keeping existing cookie).');
  }

  try {
    const parsed = JSON.parse(responseText);
    if (parsed && parsed.token) {
      logDetail(`Refresh response token received length=${String(parsed.token).length}`);
    }
  } catch (_error) {
    logDetail(`Refresh response text=${responseText.slice(0, 200)}`);
  }

  return true;
}

function buildTokenRefreshConfig(parsedCurl, graphqlHeaders) {
  let origin = '';
  if (parsedCurl?.url) {
    try {
      origin = new URL(parsedCurl.url).origin;
    } catch (_error) {
    }
  }
  if (!origin) {
    origin = new URL(graphqlApi).origin;
  }

  const refreshHeaders = {
    accept: '*/*',
    'content-type': 'application/json',
  };

  [
    'accept-language',
    'cache-control',
    'dnt',
    'origin',
    'pragma',
    'priority',
    'referer',
    'sec-ch-ua',
    'sec-ch-ua-mobile',
    'sec-ch-ua-platform',
    'sec-fetch-dest',
    'sec-fetch-mode',
    'sec-fetch-site',
    'user-agent',
  ].forEach((key) => {
    if (graphqlHeaders[key]) {
      refreshHeaders[key] = graphqlHeaders[key];
    }
  });

  return {
    url: `${origin}/auth/intercom/token`,
    method: 'POST',
    headers: refreshHeaders,
    body: '',
  };
}

function shouldRetry(status) {
  return status >= 500 || status === 429 || status === 408;
}

async function fetches(url, options, maxRetries = 3) {
  let lastError;
  let refreshedForThisRequest = false;
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      logDetail(`HTTP request: ${options?.method || 'GET'} ${url} attempt=${attempt + 1}/${maxRetries + 1}`);
      const response = await fetch(url, options);
      logDetail(`HTTP response: status=${response.status} ok=${response.ok} attempt=${attempt + 1}/${maxRetries + 1}`);

      if (response.status === 401 && !refreshedForThisRequest && runtime.tokenRefresh?.url) {
        await refreshAuthToken();
        refreshedForThisRequest = true;
        continue;
      }

      if (response.ok || !shouldRetry(response.status)) return response;
      throw new Error(`HTTP ${response.status}: ${response.statusText}`);
    } catch (error) {
      lastError = error;
      logDetail(`HTTP error: ${error.message} attempt=${attempt + 1}/${maxRetries + 1}`);
      if (attempt === maxRetries) throw lastError;
      const delayTime = 1000 * Math.pow(2, attempt) + Math.random() * 1000;
      await delay(delayTime);
    }
  }
  throw lastError;
}

async function parseJsonResponse(response, operationName) {
  const text = await response.text();
  if (!response.ok) {
    throw new Error(`[${operationName}] HTTP ${response.status} ${response.statusText} - ${text.slice(0, 400)}`);
  }

  let result;
  try {
    result = JSON.parse(text);
  } catch (_error) {
    throw new Error(`[${operationName}] Invalid JSON response - ${text.slice(0, 400)}`);
  }

  if (result && Array.isArray(result.errors) && result.errors.length > 0) {
    throw new Error(`[${operationName}] GraphQL errors - ${JSON.stringify(result.errors.slice(0, 2))}`);
  }
  return result;
}

function clone(value) {
  return JSON.parse(JSON.stringify(value));
}

function extractScores(result) {
  const analytics = result.data.viewer.company.pulseAnalytics;
  return {
    totalResponse: analytics.submittedResponsesCount,
    stronglyDisagree: analytics.scoreBreakdown.stronglyDisagree.submittedResponsesCount,
    disagree: analytics.scoreBreakdown.disagree.submittedResponsesCount,
    neutral: analytics.scoreBreakdown.neutral.submittedResponsesCount,
    agree: analytics.scoreBreakdown.agree.submittedResponsesCount,
    stronglyAgree: analytics.scoreBreakdown.stronglyAgree.submittedResponsesCount,
  };
}

function createHeaders(curlHeaders) {
  return {
    accept: 'application/json',
    'cache-control': 'no-cache',
    'content-type': 'application/json; charset=utf-8',
    ...curlHeaders,
  };
}

async function retrieveManagers(headers, waitMs, maxRetries) {
  logProgress('Retrieving managers (first page)...');
  const response = await fetches(graphqlApi, {
    headers,
    method: 'POST',
    body: JSON.stringify({
      id: 'ManagerFiltersFetchComponentQuery',
      query: MANAGER_QUERY,
      variables: { first: 20, after: null, searchQuery: '' },
    }),
  }, maxRetries);
  const result = await parseJsonResponse(response, 'retrieveManagers');

  state.managers.push(
    ...result.data.viewer.company.managers.edges.map((edge) => ({
      name: edge.node.name,
      title: edge.node.title,
      entityId: edge.node.entityId,
      id: edge.node.id,
    }))
  );

  const pageInfo = result.data.viewer.company.managers.pageInfo;
  logProgress(`Managers collected: ${state.managers.length}`);
  if (pageInfo.hasNextPage) {
    await delay(waitMs);
    await retrieveMoreManagers(headers, waitMs, maxRetries, pageInfo.endCursor, result.data.viewer.company.id);
  }
}

async function retrieveMoreManagers(headers, waitMs, maxRetries, after, id) {
  logProgress('Retrieving managers (next page)...');
  const response = await fetches(graphqlApi, {
    headers,
    method: 'POST',
    body: JSON.stringify({
      id: 'ManagerFiltersFetchPaginationQuery',
      query: MANAGER_PAGINATION_QUERY,
      variables: { after, first: 20, searchQuery: '', id },
    }),
  }, maxRetries);
  const result = await parseJsonResponse(response, 'retrieveMoreManagers');

  result.data.node.managers.edges.forEach((edge) => {
    const manager = edge.node;
    if (state.managers.some((m) => m.entityId === manager.entityId)) return;
    state.managers.push({
      name: manager.name,
      title: manager.title,
      entityId: manager.entityId,
      id: manager.id,
    });
  });

  const pageInfo = result.data.node.managers.pageInfo;
  logProgress(`Managers collected: ${state.managers.length}`);
  if (pageInfo.hasNextPage) {
    await delay(waitMs);
    await retrieveMoreManagers(headers, waitMs, maxRetries, pageInfo.endCursor, result.data.node.id);
  }
}

async function retrieveTeams(headers, maxRetries) {
  logProgress('Retrieving teams...');
  const response = await fetches(graphqlApi, {
    headers,
    method: 'POST',
    body: JSON.stringify({
      id: 'CustomFieldFiltersV2Query',
      query: TEAM_QUERY,
      variables: {
        fieldEntityIds: [],
        active: true,
        restrictToAllEmployeesView: null,
        selectOptionsActive: 'active_only',
      },
    }),
  }, maxRetries);
  const result = await parseJsonResponse(response, 'retrieveTeams');

  result.data.viewer.company.filterableEmployeeFields.forEach((field) => {
    if (field.name !== 'Team') return;
    state.customTeamId = field.entityId;
    state.teams.push(
      ...field.selectOptions.map((option) => ({
        name: option.name,
        entityId: option.entityId,
        id: option.id,
      }))
    );
  });
  logProgress(`Teams collected: ${state.teams.length}`);
}

async function retrieveQuestions(headers, query, maxRetries) {
  logProgress('Retrieving questions...');
  const response = await fetches(graphqlApi, {
    headers,
    method: 'POST',
    body: JSON.stringify({
      id: 'PulseResultsTableQuery',
      query: QUESTIONS_QUERY,
      variables: {
        dateRange: { start: query.start, end: query.end },
        previousDateRange: {
          start: anotherDay(query.start, -1 * dateRange(query.start, query.end) - day),
          end: anotherDay(query.end, -1 * dateRange(query.start, query.end) - day),
        },
        defaultGroupByProp: 'question',
        ages: [],
        tenures: [],
        genders: [],
        managerEntityIds: [],
        departmentEntityIds: [],
        customFields: [],
        ratingQuestionsByReviewCycle: [],
        themeEntityId: null,
        questionEntityId: null,
        first: 20,
        after: null,
        last: null,
        before: null,
        orderBy: 'Label',
        orderDirection: 'asc',
        pulseSharingEntityId: null,
        isCompareWithPrevious: true,
      },
    }),
  }, maxRetries);
  const result = await parseJsonResponse(response, 'retrieveQuestions');

  const edges = result.data.viewer.company.pulseAnalytics.resultsTableData.edges.filter((edge) => !!edge.node.score);
  edges.forEach((edge) => {
    if (edge.node.entityId in state.question) {
      state.question[edge.node.entityId].label = edge.node.label;
      return;
    }
    state.question[edge.node.entityId] = {
      label: edge.node.label,
      managers: [],
      teams: [],
    };
  });
  logProgress(`Questions retrieved: ${edges.length}`);
  return edges.map((edge) => edge.node.entityId);
}

async function countSurvey(headers, query, previous, type, maxRetries) {
  const response = await fetches(graphqlApi, {
    headers,
    method: 'POST',
    body: JSON.stringify({
      id: 'PulseResultsCommentsQuery',
      query: SCORE_QUERY,
      variables: {
        dateRange: { start: query.start, end: query.end },
        ages: [],
        tenures: [],
        genders: [],
        managerEntityIds: (query.managers || []).map((manager) => manager.entityId),
        departmentEntityIds: [],
        customFields: (query.teams || []).map((team) => ({
          entityId: query.teamId,
          valueEntityId: team.entityId,
        })),
        ratingQuestionsByReviewCycle: [],
        themeEntityId: null,
        questionEntityId: query.question,
        pulseSharingEntityId: null,
      },
    }),
  }, maxRetries);
  const result = await parseJsonResponse(response, `countSurvey:${type}`);

  const scores = extractScores(result);
  const scoreDiff = {
    totalResponse: scores.totalResponse - previous.scores.totalResponse,
    stronglyDisagree: scores.stronglyDisagree - previous.scores.stronglyDisagree,
    disagree: scores.disagree - previous.scores.disagree,
    neutral: scores.neutral - previous.scores.neutral,
    agree: scores.agree - previous.scores.agree,
    stronglyAgree: scores.stronglyAgree - previous.scores.stronglyAgree,
  };

  if (type === 'managers') {
    let managers = (query.managers || []).map((manager) => manager);
    (previous.managers || []).forEach((prev) => {
      managers = managers.filter((current) => current.entityId !== prev.entityId);
    });
    if (managers.length === 1 && scoreDiff.totalResponse > 0) {
      const manager = managers[0];
      if (!state.question[query.question].managers) state.question[query.question].managers = [];
      state.question[query.question].managers.push({
        name: manager.name,
        title: manager.title,
        entityId: manager.entityId,
        scores: scoreDiff,
      });
    }
  }

  if (type === 'teams') {
    let teams = (query.teams || []).map((team) => team);
    (previous.teams || []).forEach((prev) => {
      teams = teams.filter((current) => current.entityId !== prev.entityId);
    });
    if (teams.length === 1 && scoreDiff.totalResponse > 0) {
      const team = teams[0];
      if (!state.question[query.question].teams) state.question[query.question].teams = [];
      state.question[query.question].teams.push({
        name: team.name,
        entityId: team.entityId,
        scores: scoreDiff,
      });
    }
  }

  return scores;
}

function totalScore(scores) {
  return scores.stronglyDisagree + scores.disagree + scores.neutral + scores.agree + scores.stronglyAgree;
}

async function findMismatchedSurveyCount() {
  const questions = clone(state.question);
  Object.keys(questions).forEach((name) => {
    const question = questions[name];
    if (question.managers && question.managers.length > 0) {
      question.managers = question.managers.filter((manager) => manager.scores.totalResponse !== totalScore(manager.scores));
    }
    if (question.teams && question.teams.length > 0) {
      question.teams = question.teams.filter((team) => team.scores.totalResponse !== totalScore(team.scores));
    }
  });
  return questions;
}

async function pickupKnowAnalysis(questionId, type) {
  if (type === 'managers') {
    return (state.question[questionId].managers || [])
      .filter((manager) => manager.scores.totalResponse === totalScore(manager.scores))
      .slice(0, 5);
  }
  if (type === 'teams') {
    return (state.question[questionId].teams || [])
      .filter((team) => team.scores.totalResponse === totalScore(team.scores))
      .slice(0, 5);
  }
  return [];
}

async function recoverSurvey(headers, query, previous, type, maxRetries) {
  const response = await fetches(graphqlApi, {
    headers,
    method: 'POST',
    body: JSON.stringify({
      id: 'PulseResultsCommentsQuery',
      query: SCORE_QUERY,
      variables: {
        dateRange: { start: query.start, end: query.end },
        ages: [],
        tenures: [],
        genders: [],
        managerEntityIds: (query.managers || []).map((manager) => manager.entityId),
        departmentEntityIds: [],
        customFields: (query.teams || []).map((team) => ({
          entityId: query.teamId,
          valueEntityId: team.entityId,
        })),
        ratingQuestionsByReviewCycle: [],
        themeEntityId: null,
        questionEntityId: query.question,
        pulseSharingEntityId: null,
      },
    }),
  }, maxRetries);
  const result = await parseJsonResponse(response, `recoverSurvey:${type}`);
  const scores = extractScores(result);

  const scoreDiff = {
    totalResponse: scores.totalResponse - previous.scores.totalResponse,
    stronglyDisagree: scores.stronglyDisagree - previous.scores.stronglyDisagree,
    disagree: scores.disagree - previous.scores.disagree,
    neutral: scores.neutral - previous.scores.neutral,
    agree: scores.agree - previous.scores.agree,
    stronglyAgree: scores.stronglyAgree - previous.scores.stronglyAgree,
  };

  if (type === 'managers') {
    let managers = (query.managers || []).map((manager) => manager);
    (previous.managers || []).forEach((prev) => {
      managers = managers.filter((current) => current.entityId !== prev.entityId);
    });
    if (managers.length === 1) {
      const manager = managers[0];
      return [scores, { name: manager.name, entityId: manager.entityId, scores: scoreDiff }];
    }
  }

  if (type === 'teams') {
    let teams = (query.teams || []).map((team) => team);
    (previous.teams || []).forEach((prev) => {
      teams = teams.filter((current) => current.entityId !== prev.entityId);
    });
    if (teams.length === 1) {
      const team = teams[0];
      return [scores, { name: team.name, entityId: team.entityId, scores: scoreDiff }];
    }
  }

  return [scores, null];
}

function createBaseQuery(config, question) {
  return {
    start: config.start,
    end: config.end,
    question,
  };
}

function createInitialCheckpoint(config) {
  return {
    version: 1,
    phase: 'renew-options',
    config: {
      start: config.start,
      end: config.end,
    },
    progress: {
      questions: [],
      questionCursor: 0,
      managerCursor: 0,
      managerPreviousScores: clone(initScores),
      teamCursor: 0,
      teamPreviousScores: clone(initScores),
    },
    state: clone(state),
    updatedAt: new Date().toISOString(),
  };
}

function canResumeCheckpoint(checkpoint, config) {
  if (!checkpoint || !checkpoint.config) return false;
  return checkpoint.config.start === config.start && checkpoint.config.end === config.end;
}

function persistCheckpoint(checkpoint) {
  checkpoint.state = clone(state);
  checkpoint.updatedAt = new Date().toISOString();
  saveJson(runtime.checkpointFile, checkpoint);
}

async function renewOptions(headers, waitMs, maxRetries) {
  logProgress('Refreshing options...');
  state.managers = [];
  state.teams = [];
  state.question = {};
  await retrieveManagers(headers, waitMs, maxRetries);
  await retrieveTeams(headers, maxRetries);
  logProgress('Options refresh completed.');
}

async function analysisManager(headers, config, question, questionIndex, waitMs, maxRetries, checkpoint) {
  const questionLabel = state.question[question]?.label || question;
  const resumeThisQuestion = checkpoint.progress.questionCursor === questionIndex;
  const startIndex = resumeThisQuestion ? checkpoint.progress.managerCursor || 0 : 0;
  let previousScores = (resumeThisQuestion && startIndex > 0 && checkpoint.progress.managerPreviousScores)
    ? checkpoint.progress.managerPreviousScores
    : clone(initScores);

  if (startIndex > 0) {
    logProgress(`[Manager] Resume: ${questionLabel} from ${startIndex}/${state.managers.length}`);
  } else {
    logProgress(`[Manager] Start: ${questionLabel} (total ${state.managers.length})`);
  }

  if (startIndex >= state.managers.length) {
    logProgress(`[Manager] Skip (already completed): ${questionLabel}`);
    return;
  }

  for (let i = startIndex; i < state.managers.length; i++) {
    previousScores = await countSurvey(headers, {
      ...createBaseQuery(config, question),
      managers: state.managers.slice(0, i + 1),
      departments: [],
      teams: [],
      teamId: '',
    }, { scores: previousScores, managers: state.managers.slice(0, i) }, 'managers', maxRetries);
    logDetail(`[Manager][${questionLabel}] index=${i + 1}/${state.managers.length} managerEntityId=${state.managers[i].entityId} scores=${JSON.stringify(previousScores)}`);

    checkpoint.phase = 'analysis';
    checkpoint.progress.questionCursor = questionIndex;
    checkpoint.progress.managerCursor = i + 1;
    checkpoint.progress.managerPreviousScores = clone(previousScores);
    checkpoint.progress.teamCursor = 0;
    checkpoint.progress.teamPreviousScores = clone(initScores);
    persistCheckpoint(checkpoint);

    if ((i + 1) % 10 === 0 || i === state.managers.length - 1) {
      logProgress(`[Manager] ${questionLabel}: ${i + 1}/${state.managers.length}`);
    }
    await delay(waitMs);
  }
  checkpoint.progress.managerCursor = state.managers.length;
  checkpoint.progress.managerPreviousScores = clone(previousScores);
  persistCheckpoint(checkpoint);
  logProgress(`[Manager] Done: ${questionLabel}`);
}

async function analysisTeam(headers, config, question, questionIndex, waitMs, maxRetries, checkpoint) {
  const questionLabel = state.question[question]?.label || question;
  const resumeThisQuestion = checkpoint.progress.questionCursor === questionIndex;
  const startIndex = resumeThisQuestion ? checkpoint.progress.teamCursor || 0 : 0;
  let previousScores = (resumeThisQuestion && startIndex > 0 && checkpoint.progress.teamPreviousScores)
    ? checkpoint.progress.teamPreviousScores
    : clone(initScores);

  if (startIndex > 0) {
    logProgress(`[Team] Resume: ${questionLabel} from ${startIndex}/${state.teams.length}`);
  } else {
    logProgress(`[Team] Start: ${questionLabel} (total ${state.teams.length})`);
  }

  if (startIndex >= state.teams.length) {
    logProgress(`[Team] Skip (already completed): ${questionLabel}`);
    return;
  }

  for (let i = startIndex; i < state.teams.length; i++) {
    previousScores = await countSurvey(headers, {
      ...createBaseQuery(config, question),
      managers: [],
      departments: [],
      teams: state.teams.slice(0, i + 1),
      teamId: state.customTeamId,
    }, { scores: previousScores, teams: state.teams.slice(0, i) }, 'teams', maxRetries);
    logDetail(`[Team][${questionLabel}] index=${i + 1}/${state.teams.length} teamEntityId=${state.teams[i].entityId} scores=${JSON.stringify(previousScores)}`);

    checkpoint.phase = 'analysis';
    checkpoint.progress.questionCursor = questionIndex;
    checkpoint.progress.teamCursor = i + 1;
    checkpoint.progress.teamPreviousScores = clone(previousScores);
    persistCheckpoint(checkpoint);

    if ((i + 1) % 10 === 0 || i === state.teams.length - 1) {
      logProgress(`[Team] ${questionLabel}: ${i + 1}/${state.teams.length}`);
    }
    await delay(waitMs);
  }
  checkpoint.progress.teamCursor = state.teams.length;
  checkpoint.progress.teamPreviousScores = clone(previousScores);
  persistCheckpoint(checkpoint);
  logProgress(`[Team] Done: ${questionLabel}`);
}

async function fixIncorrectSurveyScore(headers, config, waitMs, maxRetries, checkpoint) {
  const questions = await findMismatchedSurveyCount();
  const questionIds = Object.keys(questions);
  logProgress(`Fixing mismatched survey scores for ${questionIds.length} questions...`);

  for (const questionId of questionIds) {
    const question = questions[questionId];
    let baseManager = await pickupKnowAnalysis(questionId, 'managers');
    if (baseManager.length > 0 && question.managers && question.managers.length > 0) {
      logProgress(`[Fix][Manager] ${questions[questionId].label || questionId}: ${question.managers.length} records`);
      let result = await recoverSurvey(headers, {
        ...createBaseQuery(config, questionId),
        managers: baseManager,
        departments: [],
        teams: [],
        teamId: '',
      }, { scores: clone(initScores), managers: [] }, 'managers-init', maxRetries);
      let previousScores = result[0];
      await delay(waitMs);

      for (const manager of question.managers) {
        result = await recoverSurvey(headers, {
          ...createBaseQuery(config, questionId),
          managers: [...baseManager, manager],
          departments: [],
          teams: [],
          teamId: '',
        }, { scores: previousScores, managers: baseManager }, 'managers', maxRetries);

        previousScores = result[0];
        const entity = result[1];
        baseManager = [...baseManager, manager];
        if (entity) {
          state.question[questionId].managers
            .filter((d) => d.entityId === manager.entityId)
            .forEach((d) => { d.scores = entity.scores; });
          persistCheckpoint(checkpoint);
        }
        await delay(waitMs);
      }
    }
    persistCheckpoint(checkpoint);
  }

  for (const questionId of questionIds) {
    const question = questions[questionId];
    let baseTeam = await pickupKnowAnalysis(questionId, 'teams');
    if (baseTeam.length > 0 && question.teams && question.teams.length > 0) {
      logProgress(`[Fix][Team] ${questions[questionId].label || questionId}: ${question.teams.length} records`);
      let result = await recoverSurvey(headers, {
        ...createBaseQuery(config, questionId),
        managers: [],
        departments: [],
        teams: baseTeam,
        teamId: state.customTeamId,
      }, { scores: clone(initScores), teams: [] }, 'teams-init', maxRetries);
      let previousScores = result[0];
      await delay(waitMs);

      for (const team of question.teams) {
        result = await recoverSurvey(headers, {
          ...createBaseQuery(config, questionId),
          managers: [],
          departments: [],
          teams: [...baseTeam, team],
          teamId: state.customTeamId,
        }, { scores: previousScores, teams: baseTeam }, 'teams', maxRetries);

        previousScores = result[0];
        const entity = result[1];
        baseTeam = [...baseTeam, team];
        if (entity) {
          state.question[questionId].teams
            .filter((d) => d.entityId === team.entityId)
            .forEach((d) => { d.scores = entity.scores; });
          persistCheckpoint(checkpoint);
        }
        await delay(waitMs);
      }
    }
    persistCheckpoint(checkpoint);
  }
  logProgress('Mismatched survey score fix completed.');
}

async function analysis(headers, config, waitMs, maxRetries, checkpoint) {
  logProgress('Analysis started.');
  if (checkpoint.phase === 'analysis' && checkpoint.progress.questions.length === 0) {
    checkpoint.progress.questions = await retrieveQuestions(headers, createBaseQuery(config), maxRetries);
    persistCheckpoint(checkpoint);
  }

  if (checkpoint.phase === 'analysis') {
    const questions = checkpoint.progress.questions;
    const startQuestionIndex = checkpoint.progress.questionCursor || 0;
    for (let index = startQuestionIndex; index < questions.length; index++) {
      const question = questions[index];
      const questionLabel = state.question[question]?.label || question;
      logProgress(`Question ${index + 1}/${questions.length}: ${questionLabel}`);
      await analysisManager(headers, config, question, index, waitMs, maxRetries, checkpoint);
      await analysisTeam(headers, config, question, index, waitMs, maxRetries, checkpoint);

      checkpoint.progress.questionCursor = index + 1;
      checkpoint.progress.managerCursor = 0;
      checkpoint.progress.managerPreviousScores = clone(initScores);
      checkpoint.progress.teamCursor = 0;
      checkpoint.progress.teamPreviousScores = clone(initScores);
      persistCheckpoint(checkpoint);
    }
    checkpoint.phase = 'fix';
    persistCheckpoint(checkpoint);
  }

  if (checkpoint.phase === 'fix') {
    await fixIncorrectSurveyScore(headers, config, waitMs, maxRetries, checkpoint);
    checkpoint.phase = 'completed';
    persistCheckpoint(checkpoint);
  }

  logProgress('Analysis completed.');
  return state.question;
}

function usage() {
  console.log([
    'Usage:',
    '  node src/local-analysis.js --curl ./src/curl.sh [--start YYYY-MM-DD] [--end YYYY-MM-DD] [--output ./temp/result.json] [--delay-ms 1000] [--max-retries 3] [--checkpoint ./temp/xxx.checkpoint.json] [--log-file ./temp/xxx.log] [--reset-checkpoint] [--no-resume]',
    '',
    'Notes:',
    '  1. --curl 請提供包含完整 curl 指令的檔案路徑。',
    '  2. --start / --end 可省略，會嘗試從 referer、curl URL 或 data-raw 內的 dateRange 自動讀取。',
    '  3. 會輸出結果 JSON，並寫入詳細執行 log。',
    '  4. 預設啟用 checkpoint 續跑；可用 --reset-checkpoint 重跑。',
    '  5. 發生 401 時會自動以 /auth/intercom/token refresh token。',
  ].join('\n'));
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  if (args.help || !args.curl) {
    usage();
    process.exit(args.help ? 0 : 1);
  }

  const curlFilePath = path.resolve(args.curl);
  if (!fs.existsSync(curlFilePath)) {
    throw new Error(`Curl file not found: ${curlFilePath}`);
  }

  const runId = new Date().toISOString().replace(/[:.]/g, '-');
  runtime.logFile = path.resolve(args['log-file'] || path.join(__dirname, `../temp/local-analysis-${runId}.log`));
  fs.mkdirSync(path.dirname(runtime.logFile), { recursive: true });

  logProgress(`Log file: ${runtime.logFile}`);
  logProgress(`Reading curl file: ${curlFilePath}`);
  const curlCommand = fs.readFileSync(curlFilePath, 'utf8');
  const parsed = parseCurlCommand(curlCommand);
  const curlHeaders = parsed.headers;
  const headers = createHeaders(curlHeaders);
  runtime.graphqlHeaders = headers;
  const waitMs = Number(args['delay-ms'] || 1000);
  const maxRetries = Number(args['max-retries'] || 3);
  runtime.tokenRefresh = buildTokenRefreshConfig(parsed, headers);
  logProgress(`Token refresh enabled: ${runtime.tokenRefresh.url}`);

  let start = normalizeDate(args.start || '');
  let end = normalizeDate(args.end || '');
  if (!start || !end) {
    const extractedDates = extractDatesFromCurlCommand(curlCommand, parsed);
    start = start || extractedDates.start;
    end = end || extractedDates.end;
  }

  if (!start || !end) {
    throw new Error('Missing start/end. Provide --start and --end, or include them in --curl URL query.');
  }
  if (!headers.cookie) {
    throw new Error('Cannot find cookie in curl file. Please include -H "cookie: ..." or --cookie in that curl command.');
  }

  const config = { start, end };
  const defaultName = `${start.replace(/-/g, '')}-${end.replace(/-/g, '')}.json`;
  const output = path.resolve(args.output || path.join(__dirname, `../temp/${defaultName}`));
  runtime.checkpointFile = path.resolve(args.checkpoint || path.join(__dirname, `../temp/local-analysis-${defaultName}.checkpoint.json`));

  const resetCheckpoint = !!args['reset-checkpoint'];
  const noResume = !!args['no-resume'];
  if (resetCheckpoint && fs.existsSync(runtime.checkpointFile)) {
    fs.unlinkSync(runtime.checkpointFile);
    logProgress(`Checkpoint reset: ${runtime.checkpointFile}`);
  }

  logProgress(`Running analysis for date range ${start} ~ ${end}`);
  logProgress(`Checkpoint file: ${runtime.checkpointFile}`);

  let checkpoint = parseJsonFile(runtime.checkpointFile);
  if (checkpoint && !noResume && canResumeCheckpoint(checkpoint, config) && checkpoint.phase !== 'completed') {
    logProgress(`Resuming from checkpoint phase=${checkpoint.phase}, questionCursor=${checkpoint.progress?.questionCursor || 0}, managerCursor=${checkpoint.progress?.managerCursor || 0}, teamCursor=${checkpoint.progress?.teamCursor || 0}`);
    restoreState(checkpoint.state);
  } else {
    checkpoint = createInitialCheckpoint(config);
    persistCheckpoint(checkpoint);
    logProgress('Created new checkpoint.');
  }

  if (checkpoint.phase === 'renew-options') {
    await renewOptions(headers, waitMs, maxRetries);
    checkpoint.phase = 'analysis';
    checkpoint.progress = {
      questions: [],
      questionCursor: 0,
      managerCursor: 0,
      managerPreviousScores: clone(initScores),
      teamCursor: 0,
      teamPreviousScores: clone(initScores),
    };
    persistCheckpoint(checkpoint);
  } else {
    logProgress(`Skip renewOptions (phase=${checkpoint.phase}).`);
  }

  const result = await analysis(headers, config, waitMs, maxRetries, checkpoint);

  fs.mkdirSync(path.dirname(output), { recursive: true });
  fs.writeFileSync(output, JSON.stringify(result, null, 2), 'utf8');
  logProgress(`Output written: ${output}`);
}

main().catch((error) => {
  logError(error, 'main');
  process.exit(1);
});
