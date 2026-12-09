(function (global, factory) {
	typeof exports === 'object' && typeof module !== 'undefined' ? module.exports = factory() :
	typeof define === 'function' && define.amd ? define(factory) :
	(global = typeof globalThis !== 'undefined' ? globalThis : global || self, global.urlParser = factory());
})(this, (function () { 'use strict';

	function getDefaultExportFromCjs (x) {
		return x && x.__esModule && Object.prototype.hasOwnProperty.call(x, 'default') ? x['default'] : x;
	}

	function _typeof(o) {
	  "@babel/helpers - typeof";

	  return _typeof = "function" == typeof Symbol && "symbol" == typeof Symbol.iterator ? function (o) {
	    return typeof o;
	  } : function (o) {
	    return o && "function" == typeof Symbol && o.constructor === Symbol && o !== Symbol.prototype ? "symbol" : typeof o;
	  }, _typeof(o);
	}

	var util = {};

	var hasRequiredUtil;
	function requireUtil() {
	  if (hasRequiredUtil) return util;
	  hasRequiredUtil = 1;
	  util.getQueryParams = function getQueryParams(qs) {
	    if (typeof qs !== 'string') {
	      return {};
	    }
	    qs = qs.split('+').join(' ');
	    var params = {};
	    var match = qs.match(/(?:[?](?:[^=]+)=(?:[^&#]*)(?:[&](?:[^=]+)=(?:[^&#]*))*(?:[#].*)?)|(?:[#].*)/);
	    var split;
	    if (match === null) {
	      return {};
	    }
	    split = match[0].substr(1).split(/[&#=]/);
	    for (var i = 0; i < split.length; i += 2) {
	      params[decodeURIComponent(split[i])] = decodeURIComponent(split[i + 1] || '');
	    }
	    return params;
	  };
	  util.combineParams = function combineParams(params, hasParams) {
	    if (_typeof(params) !== 'object') {
	      return '';
	    }
	    var combined = '';
	    var i = 0;
	    var keys = Object.keys(params);
	    if (keys.length === 0) {
	      return '';
	    }

	    //always have parameters in the same order
	    keys.sort();
	    if (!hasParams) {
	      combined += '?' + keys[0] + '=' + params[keys[0]];
	      i += 1;
	    }
	    for (; i < keys.length; i += 1) {
	      combined += '&' + keys[i] + '=' + params[keys[i]];
	    }
	    return combined;
	  };

	  //parses strings like 1h30m20s to seconds
	  function getLetterTime(timeString) {
	    var totalSeconds = 0;
	    var timeValues = {
	      's': 1,
	      'm': 1 * 60,
	      'h': 1 * 60 * 60,
	      'd': 1 * 60 * 60 * 24,
	      'w': 1 * 60 * 60 * 24 * 7
	    };
	    var timePairs;

	    //expand to "1 h 30 m 20 s" and split
	    timeString = timeString.replace(/([smhdw])/g, ' $1 ').trim();
	    timePairs = timeString.split(' ');
	    for (var i = 0; i < timePairs.length; i += 2) {
	      totalSeconds += parseInt(timePairs[i], 10) * timeValues[timePairs[i + 1] || 's'];
	    }
	    return totalSeconds;
	  }

	  //parses strings like 1:30:20 to seconds
	  function getColonTime(timeString) {
	    var totalSeconds = 0;
	    var timeValues = [1, 1 * 60, 1 * 60 * 60, 1 * 60 * 60 * 24, 1 * 60 * 60 * 24 * 7];
	    var timePairs = timeString.split(':');
	    for (var i = 0; i < timePairs.length; i++) {
	      totalSeconds += parseInt(timePairs[i], 10) * timeValues[timePairs.length - i - 1];
	    }
	    return totalSeconds;
	  }
	  util.getTime = function getTime(timeString) {
	    if (typeof timeString === 'undefined') {
	      return 0;
	    }
	    if (timeString.match(/^(\d+[smhdw]?)+$/)) {
	      return getLetterTime(timeString);
	    }
	    if (timeString.match(/^(\d+:?)+$/)) {
	      return getColonTime(timeString);
	    }
	    return 0;
	  };
	  return util;
	}

	var urlParser;
	var hasRequiredUrlParser;
	function requireUrlParser() {
	  if (hasRequiredUrlParser) return urlParser;
	  hasRequiredUrlParser = 1;
	  var _require$$ = requireUtil(),
	    getQueryParams = _require$$.getQueryParams;
	  function UrlParser() {
	    for (var _i = 0, _arr = ['parseProvider', 'parse', 'bind', 'create']; _i < _arr.length; _i++) {
	      var key = _arr[_i];
	      this[key] = this[key].bind(this);
	    }
	    this.plugins = {};
	  }
	  urlParser = UrlParser;
	  UrlParser.prototype.parseProvider = function (url) {
	    var match = url.match(/(?:(?:https?:)?\/\/)?(?:[^.]+\.)?(\w+)\./i);
	    return match ? match[1] : undefined;
	  };
	  UrlParser.prototype.parse = function (url) {
	    if (typeof url === 'undefined') {
	      return undefined;
	    }
	    var provider = this.parseProvider(url);
	    var result;
	    var plugin = this.plugins[provider];
	    if (!provider || !plugin || !plugin.parse) {
	      return undefined;
	    }
	    result = plugin.parse.call(plugin, url, getQueryParams(url));
	    if (result) {
	      result = removeEmptyParameters(result);
	      result.provider = plugin.provider;
	    }
	    return result;
	  };
	  UrlParser.prototype.bind = function (plugin) {
	    this.plugins[plugin.provider] = plugin;
	    if (plugin.alternatives) {
	      for (var i = 0; i < plugin.alternatives.length; i += 1) {
	        this.plugins[plugin.alternatives[i]] = plugin;
	      }
	    }
	  };
	  UrlParser.prototype.create = function (op) {
	    if (_typeof(op) !== 'object' || _typeof(op.videoInfo) !== 'object') {
	      return undefined;
	    }
	    var vi = op.videoInfo;
	    var params = op.params;
	    var plugin = this.plugins[vi.provider];
	    params = params === 'internal' ? vi.params : params || {};
	    if (plugin) {
	      op.format = op.format || plugin.defaultFormat;
	      // eslint-disable-next-line no-prototype-builtins
	      if (plugin.formats.hasOwnProperty(op.format)) {
	        return plugin.formats[op.format].apply(plugin, [vi, Object.assign({}, params)]);
	      }
	    }
	    return undefined;
	  };
	  function removeEmptyParameters(result) {
	    if (result.params && Object.keys(result.params).length === 0) {
	      delete result.params;
	    }
	    return result;
	  }
	  return urlParser;
	}

	var base;
	var hasRequiredBase;
	function requireBase() {
	  if (hasRequiredBase) return base;
	  hasRequiredBase = 1;
	  var UrlParser = requireUrlParser();
	  var parser = new UrlParser();
	  base = parser;
	  return base;
	}

	var allocine;
	var hasRequiredAllocine;
	function requireAllocine() {
	  if (hasRequiredAllocine) return allocine;
	  hasRequiredAllocine = 1;
	  function Allocine() {
	    this.provider = 'allocine';
	    this.alternatives = [];
	    this.defaultFormat = 'embed';
	    this.formats = {
	      embed: this.createEmbedUrl
	    };
	    this.mediaTypes = {
	      VIDEO: 'video'
	    };
	  }
	  allocine = Allocine;
	  Allocine.prototype.parseUrl = function (url) {
	    var match = url.match(/(?:\/video\/player_gen_cmedia=)([A-Za-z0-9]+)/i);
	    return match ? match[1] : undefined;
	  };
	  Allocine.prototype.parse = function (url) {
	    var result = {
	      mediaType: this.mediaTypes.VIDEO,
	      id: this.parseUrl(url)
	    };
	    return result.id ? result : undefined;
	  };
	  Allocine.prototype.createEmbedUrl = function (vi) {
	    if (!vi.id || vi.mediaType !== this.mediaTypes.VIDEO) {
	      return undefined;
	    }
	    return 'https://player.allocine.fr/' + vi.id + '.html';
	  };
	  requireBase().bind(new Allocine());
	  return allocine;
	}

	var canalplus;
	var hasRequiredCanalplus;
	function requireCanalplus() {
	  if (hasRequiredCanalplus) return canalplus;
	  hasRequiredCanalplus = 1;
	  var _require$$ = requireUtil(),
	    combineParams = _require$$.combineParams;
	  function CanalPlus() {
	    this.provider = 'canalplus';
	    this.defaultFormat = 'embed';
	    this.formats = {
	      embed: this.createEmbedUrl
	    };
	    this.mediaTypes = {
	      VIDEO: 'video'
	    };
	  }
	  canalplus = CanalPlus;
	  CanalPlus.prototype.parseParameters = function (params) {
	    delete params.vid;
	    return params;
	  };
	  CanalPlus.prototype.parse = function (url, params) {
	    var _this = this;
	    var result = {
	      mediaType: this.mediaTypes.VIDEO,
	      id: params.vid
	    };
	    result.params = _this.parseParameters(params);
	    if (!result.id) {
	      return undefined;
	    }
	    return result;
	  };
	  CanalPlus.prototype.createEmbedUrl = function (vi, params) {
	    if (!vi.id || vi.mediaType !== this.mediaTypes.VIDEO) {
	      return undefined;
	    }
	    var url = 'http://player.canalplus.fr/embed/';
	    params.vid = vi.id;
	    url += combineParams(params);
	    return url;
	  };
	  requireBase().bind(new CanalPlus());
	  return canalplus;
	}

	var coub;
	var hasRequiredCoub;
	function requireCoub() {
	  if (hasRequiredCoub) return coub;
	  hasRequiredCoub = 1;
	  var _require$$ = requireUtil(),
	    combineParams = _require$$.combineParams;
	  function Coub() {
	    this.provider = 'coub';
	    this.defaultFormat = 'long';
	    this.formats = {
	      "long": this.createLongUrl,
	      embed: this.createEmbedUrl
	    };
	    this.mediaTypes = {
	      VIDEO: 'video'
	    };
	  }
	  coub = Coub;
	  Coub.prototype.parseUrl = function (url) {
	    var match = url.match(/(?:embed|view)\/([a-zA-Z\d]+)/i);
	    return match ? match[1] : undefined;
	  };
	  Coub.prototype.parse = function (url, params) {
	    var result = {
	      mediaType: this.mediaTypes.VIDEO,
	      params: params,
	      id: this.parseUrl(url)
	    };
	    if (!result.id) {
	      return undefined;
	    }
	    return result;
	  };
	  Coub.prototype.createUrl = function (baseUrl, vi, params) {
	    if (!vi.id || vi.mediaType !== this.mediaTypes.VIDEO) {
	      return undefined;
	    }
	    var url = baseUrl + vi.id;
	    url += combineParams(params);
	    return url;
	  };
	  Coub.prototype.createLongUrl = function (vi, params) {
	    return this.createUrl('https://coub.com/view/', vi, params);
	  };
	  Coub.prototype.createEmbedUrl = function (vi, params) {
	    return this.createUrl('//coub.com/embed/', vi, params);
	  };
	  requireBase().bind(new Coub());
	  return coub;
	}

	var dailymotion;
	var hasRequiredDailymotion;
	function requireDailymotion() {
	  if (hasRequiredDailymotion) return dailymotion;
	  hasRequiredDailymotion = 1;
	  var _require$$ = requireUtil(),
	    combineParams = _require$$.combineParams,
	    getTime = _require$$.getTime;
	  function Dailymotion() {
	    this.provider = 'dailymotion';
	    this.alternatives = ['dai'];
	    this.defaultFormat = 'long';
	    this.formats = {
	      "short": this.createShortUrl,
	      "long": this.createLongUrl,
	      embed: this.createEmbedUrl,
	      image: this.createImageUrl
	    };
	    this.mediaTypes = {
	      VIDEO: 'video'
	    };
	  }
	  dailymotion = Dailymotion;
	  Dailymotion.prototype.parseParameters = function (params) {
	    return this.parseTime(params);
	  };
	  Dailymotion.prototype.parseTime = function (params) {
	    if (params.start) {
	      params.start = getTime(params.start);
	    }
	    return params;
	  };
	  Dailymotion.prototype.parseUrl = function (url) {
	    var match = url.match(/(?:\/video|ly)\/([A-Za-z0-9]+)/i);
	    return match ? match[1] : undefined;
	  };
	  Dailymotion.prototype.parse = function (url, params) {
	    var _this = this;
	    var result = {
	      mediaType: this.mediaTypes.VIDEO,
	      params: _this.parseParameters(params),
	      id: _this.parseUrl(url)
	    };
	    return result.id ? result : undefined;
	  };
	  Dailymotion.prototype.createUrl = function (base, vi, params) {
	    if (!vi.id || vi.mediaType !== this.mediaTypes.VIDEO) {
	      return undefined;
	    }
	    return base + vi.id + combineParams(params);
	  };
	  Dailymotion.prototype.createShortUrl = function (vi, params) {
	    return this.createUrl('https://dai.ly/', vi, params);
	  };
	  Dailymotion.prototype.createLongUrl = function (vi, params) {
	    return this.createUrl('https://dailymotion.com/video/', vi, params);
	  };
	  Dailymotion.prototype.createEmbedUrl = function (vi, params) {
	    return this.createUrl('https://www.dailymotion.com/embed/video/', vi, params);
	  };
	  Dailymotion.prototype.createImageUrl = function (vi, params) {
	    delete params.start;
	    return this.createUrl('https://www.dailymotion.com/thumbnail/video/', vi, params);
	  };
	  requireBase().bind(new Dailymotion());
	  return dailymotion;
	}

	var loom;
	var hasRequiredLoom;
	function requireLoom() {
	  if (hasRequiredLoom) return loom;
	  hasRequiredLoom = 1;
	  var _require$$ = requireUtil(),
	    combineParams = _require$$.combineParams;
	  function Loom() {
	    this.provider = 'loom';
	    this.defaultFormat = 'long';
	    this.formats = {
	      "long": this.createLongUrl,
	      embed: this.createEmbedUrl
	    };
	    this.mediaTypes = {
	      VIDEO: 'video'
	    };
	  }
	  loom = Loom;
	  Loom.prototype.parseUrl = function (url) {
	    var match = url.match(/(?:share|embed)\/([a-zA-Z\d]+)/i);
	    return match ? match[1] : undefined;
	  };
	  Loom.prototype.parse = function (url, params) {
	    var result = {
	      mediaType: this.mediaTypes.VIDEO,
	      params: params,
	      id: this.parseUrl(url)
	    };
	    return result.id ? result : undefined;
	  };
	  Loom.prototype.createUrl = function (baseUrl, vi, params) {
	    if (!vi.id || vi.mediaType !== this.mediaTypes.VIDEO) {
	      return undefined;
	    }
	    var url = baseUrl + vi.id;
	    url += combineParams(params);
	    return url;
	  };
	  Loom.prototype.createLongUrl = function (vi, params) {
	    return this.createUrl('https://loom.com/share/', vi, params);
	  };
	  Loom.prototype.createEmbedUrl = function (vi, params) {
	    return this.createUrl('//loom.com/embed/', vi, params);
	  };
	  requireBase().bind(new Loom());
	  return loom;
	}

	var livid;
	var hasRequiredLivid;
	function requireLivid() {
	  if (hasRequiredLivid) return livid;
	  hasRequiredLivid = 1;
	  var _require$$ = requireUtil(),
	    combineParams = _require$$.combineParams;
	  function Livid() {
	    this.provider = 'livid';
	    this.defaultFormat = 'long';
	    this.formats = {
	      "long": this.createLongUrl,
	      embed: this.createEmbedUrl
	    };
	    this.mediaTypes = {
	      VIDEO: 'video'
	    };
	  }
	  livid = Livid;
	  Livid.prototype.parseUrl = function (url) {
	    var match = url.match(/(?:watch|embed)\/([\w-]+)/i);
	    return match ? match[1] : undefined;
	  };
	  Livid.prototype.parse = function (url, params) {
	    var result = {
	      mediaType: this.mediaTypes.VIDEO,
	      params: params,
	      id: this.parseUrl(url)
	    };
	    return result.id ? result : undefined;
	  };
	  Livid.prototype.createUrl = function (baseUrl, vi, params) {
	    if (!vi.id || vi.mediaType !== this.mediaTypes.VIDEO) {
	      return undefined;
	    }
	    var url = baseUrl + vi.id;
	    url += combineParams(params);
	    return url;
	  };
	  Livid.prototype.createLongUrl = function (vi, params) {
	    return this.createUrl('https://livid.com/watch/', vi, params);
	  };
	  Livid.prototype.createEmbedUrl = function (vi, params) {
	    return this.createUrl('https://livid.com/embed/', vi, params);
	  };
	  requireBase().bind(new Livid());
	  return livid;
	}

	var tella;
	var hasRequiredTella;
	function requireTella() {
	  if (hasRequiredTella) return tella;
	  hasRequiredTella = 1;
	  var _require$$ = requireUtil(),
	    combineParams = _require$$.combineParams;
	  function Tella() {
	    this.provider = 'tella';
	    this.defaultFormat = 'long';
	    this.formats = {
	      "long": this.createLongUrl,
	      embed: this.createEmbedUrl
	    };
	    this.mediaTypes = {
	      VIDEO: 'video'
	    };
	  }
	  tella = Tella;
	  Tella.prototype.parseUrl = function (url) {
	    var match = url.match(/(?:video)\/([\w-]+)/i);
	    return match ? match[1] : undefined;
	  };
	  Tella.prototype.parse = function (url, params) {
	    var result = {
	      mediaType: this.mediaTypes.VIDEO,
	      params: params,
	      id: this.parseUrl(url)
	    };
	    return result.id ? result : undefined;
	  };
	  Tella.prototype.createUrl = function (baseUrl, vi, params) {
	    if (!vi.id || vi.mediaType !== this.mediaTypes.VIDEO) {
	      return undefined;
	    }
	    var url = baseUrl + vi.id;
	    url += combineParams(params);
	    return url;
	  };
	  Tella.prototype.createLongUrl = function (vi, params) {
	    return this.createUrl('https://www.tella.tv/video/', vi, params);
	  };
	  Tella.prototype.createEmbedUrl = function (vi, params) {
	    return this.createUrl('https://www.tella.tv/video/', vi, params);
	  };
	  requireBase().bind(new Tella());
	  return tella;
	}

	var twitch;
	var hasRequiredTwitch;
	function requireTwitch() {
	  if (hasRequiredTwitch) return twitch;
	  hasRequiredTwitch = 1;
	  var _require$$ = requireUtil(),
	    combineParams = _require$$.combineParams,
	    getTime = _require$$.getTime;
	  function Twitch() {
	    this.provider = 'twitch';
	    this.defaultFormat = 'long';
	    this.formats = {
	      "long": this.createLongUrl,
	      embed: this.createEmbedUrl
	    };
	    this.mediaTypes = {
	      VIDEO: 'video',
	      STREAM: 'stream',
	      CLIP: 'clip'
	    };
	  }
	  twitch = Twitch;
	  Twitch.prototype.seperateId = function (id) {
	    return {
	      pre: id[0],
	      id: id.substr(1)
	    };
	  };
	  Twitch.prototype.parseChannel = function (result, params) {
	    var channel = params.channel || params.utm_content || result.channel;
	    delete params.utm_content;
	    delete params.channel;
	    return channel;
	  };
	  Twitch.prototype.parseUrl = function (url, result, params) {
	    var match;
	    match = url.match(/(clips\.)?twitch\.tv\/(?:(?:videos\/(\d+))|(\w+(?:-[\w\d-]+)?)(?:\/clip\/(\w+))?)/i);
	    if (match && match[2]) {
	      //video
	      result.id = 'v' + match[2];
	    } else if (params.video) {
	      //video embed
	      result.id = params.video;
	      delete params.video;
	    } else if (params.clip) {
	      //clips embed
	      result.id = params.clip;
	      result.isClip = true;
	      delete params.clip;
	    } else if (match && match[1] && match[3]) {
	      //clips.twitch.tv/id
	      result.id = match[3];
	      result.isClip = true;
	    } else if (match && match[3] && match[4]) {
	      //twitch.tv/channel/clip/id
	      result.channel = match[3];
	      result.id = match[4];
	      result.isClip = true;
	    } else if (match && match[3]) {
	      result.channel = match[3];
	    }
	    return result;
	  };
	  Twitch.prototype.parseMediaType = function (result) {
	    var mediaType;
	    if (result.id) {
	      if (result.isClip) {
	        mediaType = this.mediaTypes.CLIP;
	        delete result.isClip;
	      } else {
	        mediaType = this.mediaTypes.VIDEO;
	      }
	    } else if (result.channel) {
	      mediaType = this.mediaTypes.STREAM;
	    }
	    return mediaType;
	  };
	  Twitch.prototype.parseParameters = function (params) {
	    if (params.t) {
	      params.start = getTime(params.t);
	      delete params.t;
	    }
	    return params;
	  };
	  Twitch.prototype.parse = function (url, params) {
	    var _this = this;
	    var result = {};
	    result = _this.parseUrl(url, result, params);
	    result.channel = _this.parseChannel(result, params);
	    result.mediaType = _this.parseMediaType(result);
	    result.params = _this.parseParameters(params);
	    return result.channel || result.id ? result : undefined;
	  };
	  Twitch.prototype.createLongUrl = function (vi, params) {
	    var url = '';
	    if (vi.mediaType === this.mediaTypes.STREAM && vi.channel) {
	      url = 'https://twitch.tv/' + vi.channel;
	    } else if (vi.mediaType === this.mediaTypes.VIDEO && vi.id) {
	      var sep = this.seperateId(vi.id);
	      url = 'https://twitch.tv/videos/' + sep.id;
	      if (params.start) {
	        params.t = params.start + 's';
	        delete params.start;
	      }
	    } else if (vi.mediaType === this.mediaTypes.CLIP && vi.id) {
	      if (vi.channel) {
	        url = 'https://www.twitch.tv/' + vi.channel + '/clip/' + vi.id;
	      } else {
	        url = 'https://clips.twitch.tv/' + vi.id;
	      }
	    } else {
	      return undefined;
	    }
	    url += combineParams(params);
	    return url;
	  };
	  Twitch.prototype.createEmbedUrl = function (vi, params) {
	    var url = 'https://player.twitch.tv/';
	    if (vi.mediaType === this.mediaTypes.STREAM && vi.channel) {
	      params.channel = vi.channel;
	    } else if (vi.mediaType === this.mediaTypes.VIDEO && vi.id) {
	      params.video = vi.id;
	      if (params.start) {
	        params.t = params.start + 's';
	        delete params.start;
	      }
	    } else if (vi.mediaType === this.mediaTypes.CLIP && vi.id) {
	      url = 'https://clips.twitch.tv/embed';
	      params.clip = vi.id;
	    } else {
	      return undefined;
	    }
	    url += combineParams(params);
	    return url;
	  };
	  requireBase().bind(new Twitch());
	  return twitch;
	}

	var vimeo;
	var hasRequiredVimeo;
	function requireVimeo() {
	  if (hasRequiredVimeo) return vimeo;
	  hasRequiredVimeo = 1;
	  var _require$$ = requireUtil(),
	    combineParams = _require$$.combineParams,
	    getTime = _require$$.getTime;
	  function Vimeo() {
	    this.provider = 'vimeo';
	    this.alternatives = ['vimeopro'];
	    this.defaultFormat = 'long';
	    this.formats = {
	      "long": this.createLongUrl,
	      embed: this.createEmbedUrl
	    };
	    this.mediaTypes = {
	      VIDEO: 'video'
	    };
	  }
	  vimeo = Vimeo;
	  Vimeo.prototype.parseUrl = function (url) {
	    var match = url.match(/(?:\/showcase\/\d+)?(?:\/(?:channels\/[\w]+|(?:(?:album\/\d+|groups\/[\w]+)\/)?videos?))?\/(\d+)/i);
	    return match ? match[1] : undefined;
	  };
	  Vimeo.prototype.parseHash = function (url) {
	    var match = url.match(/\/\d+\/(\w+)$/i);
	    return match ? match[1] : undefined;
	  };
	  Vimeo.prototype.parseParameters = function (params) {
	    if (params.t) {
	      params.start = getTime(params.t);
	      delete params.t;
	    }
	    if (params.h) {
	      params.hash = params.h;
	      delete params.h;
	    }
	    return params;
	  };
	  Vimeo.prototype.parse = function (url, params) {
	    var result = {
	      mediaType: this.mediaTypes.VIDEO,
	      params: this.parseParameters(params),
	      id: this.parseUrl(url)
	    };
	    var hash = this.parseHash(url, params);
	    if (hash) {
	      result.params.hash = hash;
	    }
	    return result.id ? result : undefined;
	  };
	  Vimeo.prototype.createUrl = function (baseUrl, vi, params, type) {
	    if (!vi.id || vi.mediaType !== this.mediaTypes.VIDEO) {
	      return undefined;
	    }
	    var url = baseUrl + vi.id;
	    var startTime = params.start;
	    delete params.start;
	    if (params.hash) {
	      if (type === 'embed') {
	        params.h = params.hash;
	      } else if (type === 'long') {
	        url += '/' + params.hash;
	      }
	      delete params.hash;
	    }
	    url += combineParams(params);
	    if (startTime) {
	      url += '#t=' + startTime;
	    }
	    return url;
	  };
	  Vimeo.prototype.createLongUrl = function (vi, params) {
	    return this.createUrl('https://vimeo.com/', vi, params, 'long');
	  };
	  Vimeo.prototype.createEmbedUrl = function (vi, params) {
	    return this.createUrl('//player.vimeo.com/video/', vi, params, 'embed');
	  };
	  requireBase().bind(new Vimeo());
	  return vimeo;
	}

	var wistia;
	var hasRequiredWistia;
	function requireWistia() {
	  if (hasRequiredWistia) return wistia;
	  hasRequiredWistia = 1;
	  var _require$$ = requireUtil(),
	    combineParams = _require$$.combineParams,
	    getTime = _require$$.getTime;
	  function Wistia() {
	    this.provider = 'wistia';
	    this.alternatives = [];
	    this.defaultFormat = 'long';
	    this.formats = {
	      "long": this.createLongUrl,
	      embed: this.createEmbedUrl,
	      embedjsonp: this.createEmbedJsonpUrl
	    };
	    this.mediaTypes = {
	      VIDEO: 'video',
	      EMBEDVIDEO: 'embedvideo'
	    };
	  }
	  wistia = Wistia;
	  Wistia.prototype.parseUrl = function (url) {
	    var match = url.match(/(?:(?:medias|iframe)\/|wvideo=)([\w-]+)/);
	    return match ? match[1] : undefined;
	  };
	  Wistia.prototype.parseChannel = function (url) {
	    var match = url.match(/(?:(?:https?:)?\/\/)?([^.]*)\.wistia\./);
	    var channel = match ? match[1] : undefined;
	    if (channel === 'fast' || channel === 'content') {
	      return undefined;
	    }
	    return channel;
	  };
	  Wistia.prototype.parseParameters = function (params, result) {
	    if (params.wtime) {
	      params.start = getTime(params.wtime);
	      delete params.wtime;
	    }
	    if (params.wvideo === result.id) {
	      delete params.wvideo;
	    }
	    return params;
	  };
	  Wistia.prototype.parseMediaType = function (result) {
	    if (result.id && result.channel) {
	      return this.mediaTypes.VIDEO;
	    } else if (result.id) {
	      delete result.channel;
	      return this.mediaTypes.EMBEDVIDEO;
	    } else {
	      return undefined;
	    }
	  };
	  Wistia.prototype.parse = function (url, params) {
	    var result = {
	      id: this.parseUrl(url),
	      channel: this.parseChannel(url)
	    };
	    result.params = this.parseParameters(params, result);
	    result.mediaType = this.parseMediaType(result);
	    if (!result.id) {
	      return undefined;
	    }
	    return result;
	  };
	  Wistia.prototype.createUrl = function (vi, params, url) {
	    if (params.start) {
	      params.wtime = params.start;
	      delete params.start;
	    }
	    url += combineParams(params);
	    return url;
	  };
	  Wistia.prototype.createLongUrl = function (vi, params) {
	    if (!vi.id || vi.mediaType !== this.mediaTypes.VIDEO) {
	      return undefined;
	    }
	    var url = 'https://' + vi.channel + '.wistia.com/medias/' + vi.id;
	    return this.createUrl(vi, params, url);
	  };
	  Wistia.prototype.createEmbedUrl = function (vi, params) {
	    if (!vi.id || !(vi.mediaType === this.mediaTypes.VIDEO || vi.mediaType === this.mediaTypes.EMBEDVIDEO)) {
	      return undefined;
	    }
	    var url = 'https://fast.wistia.com/embed/iframe/' + vi.id;
	    return this.createUrl(vi, params, url);
	  };
	  Wistia.prototype.createEmbedJsonpUrl = function (vi) {
	    if (!vi.id || !(vi.mediaType === this.mediaTypes.VIDEO || vi.mediaType === this.mediaTypes.EMBEDVIDEO)) {
	      return undefined;
	    }
	    return 'https://fast.wistia.com/embed/medias/' + vi.id + '.jsonp';
	  };
	  requireBase().bind(new Wistia());
	  return wistia;
	}

	var youku;
	var hasRequiredYouku;
	function requireYouku() {
	  if (hasRequiredYouku) return youku;
	  hasRequiredYouku = 1;
	  var _require$$ = requireUtil(),
	    combineParams = _require$$.combineParams;
	  function Youku() {
	    this.provider = 'youku';
	    this.defaultFormat = 'long';
	    this.formats = {
	      embed: this.createEmbedUrl,
	      "long": this.createLongUrl,
	      flash: this.createFlashUrl,
	      "static": this.createStaticUrl
	    };
	    this.mediaTypes = {
	      VIDEO: 'video'
	    };
	  }
	  youku = Youku;
	  Youku.prototype.parseUrl = function (url) {
	    var match = url.match(/(?:(?:embed|sid)\/|v_show\/id_|VideoIDS=)([a-zA-Z0-9]+)/);
	    return match ? match[1] : undefined;
	  };
	  Youku.prototype.parseParameters = function (params) {
	    if (params.VideoIDS) {
	      delete params.VideoIDS;
	    }
	    return params;
	  };
	  Youku.prototype.parse = function (url, params) {
	    var _this = this;
	    var result = {
	      mediaType: this.mediaTypes.VIDEO,
	      id: _this.parseUrl(url),
	      params: _this.parseParameters(params)
	    };
	    if (!result.id) {
	      return undefined;
	    }
	    return result;
	  };
	  Youku.prototype.createUrl = function (baseUrl, vi, params) {
	    if (!vi.id || vi.mediaType !== this.mediaTypes.VIDEO) {
	      return undefined;
	    }
	    var url = baseUrl + vi.id;
	    url += combineParams(params);
	    return url;
	  };
	  Youku.prototype.createEmbedUrl = function (vi, params) {
	    return this.createUrl('http://player.youku.com/embed/', vi, params);
	  };
	  Youku.prototype.createLongUrl = function (vi, params) {
	    return this.createUrl('http://v.youku.com/v_show/id_', vi, params);
	  };
	  Youku.prototype.createStaticUrl = function (vi, params) {
	    return this.createUrl('http://static.youku.com/v1.0.0638/v/swf/loader.swf?VideoIDS=', vi, params);
	  };
	  Youku.prototype.createFlashUrl = function (vi, params) {
	    if (!vi.id || vi.mediaType !== this.mediaTypes.VIDEO) {
	      return undefined;
	    }
	    var url = 'http://player.youku.com/player.php/sid/' + vi.id + '/v.swf';
	    url += combineParams(params);
	    return url;
	  };
	  requireBase().bind(new Youku());
	  return youku;
	}

	var youtube;
	var hasRequiredYoutube;
	function requireYoutube() {
	  if (hasRequiredYoutube) return youtube;
	  hasRequiredYoutube = 1;
	  var _require$$ = requireUtil(),
	    combineParams = _require$$.combineParams,
	    getTime = _require$$.getTime;
	  function YouTube() {
	    this.provider = 'youtube';
	    this.alternatives = ['youtu', 'ytimg'];
	    this.defaultFormat = 'long';
	    this.formats = {
	      "short": this.createShortUrl,
	      "long": this.createLongUrl,
	      embed: this.createEmbedUrl,
	      shortImage: this.createShortImageUrl,
	      longImage: this.createLongImageUrl
	    };
	    this.imageQualities = {
	      '0': '0',
	      '1': '1',
	      '2': '2',
	      '3': '3',
	      DEFAULT: 'default',
	      HQDEFAULT: 'hqdefault',
	      SDDEFAULT: 'sddefault',
	      MQDEFAULT: 'mqdefault',
	      MAXRESDEFAULT: 'maxresdefault'
	    };
	    this.defaultImageQuality = this.imageQualities.HQDEFAULT;
	    this.mediaTypes = {
	      VIDEO: 'video',
	      PLAYLIST: 'playlist',
	      SHARE: 'share',
	      CHANNEL: 'channel'
	    };
	  }
	  youtube = YouTube;
	  YouTube.prototype.parseVideoUrl = function (url) {
	    var match = url.match(/(?:(?:v|vi|be|videos|shorts|embed|live)\/(?!videoseries)|(?:v|ci)=)([\w-]{11})/i);
	    return match ? match[1] : undefined;
	  };
	  YouTube.prototype.parseChannelUrl = function (url) {
	    // Match an opaque channel ID
	    var match = url.match(/\/channel\/([\w-]+)/);
	    if (match) {
	      return {
	        id: match[1],
	        mediaType: this.mediaTypes.CHANNEL
	      };
	    }

	    // Match a vanity channel name or a user name. User urls are deprecated and
	    // currently redirect to the channel of that same name.
	    match = url.match(/\/(?:c|user)\/([\w-]+)/);
	    if (match) {
	      return {
	        name: match[1],
	        mediaType: this.mediaTypes.CHANNEL
	      };
	    }
	  };
	  YouTube.prototype.parseParameters = function (params, result) {
	    if (params.start || params.t) {
	      params.start = getTime(params.start || params.t);
	      delete params.t;
	    }
	    if (params.v === result.id) {
	      delete params.v;
	    }
	    if (params.list === result.id) {
	      delete params.list;
	    }
	    return params;
	  };
	  YouTube.prototype.parseMediaType = function (result) {
	    if (result.params.list) {
	      result.list = result.params.list;
	      delete result.params.list;
	    }
	    if (result.id && !result.params.ci) {
	      result.mediaType = this.mediaTypes.VIDEO;
	    } else if (result.list) {
	      delete result.id;
	      result.mediaType = this.mediaTypes.PLAYLIST;
	    } else if (result.params.ci) {
	      delete result.params.ci;
	      result.mediaType = this.mediaTypes.SHARE;
	    } else {
	      return undefined;
	    }
	    return result;
	  };
	  YouTube.prototype.parse = function (url, params) {
	    var channelResult = this.parseChannelUrl(url);
	    if (channelResult) {
	      return channelResult;
	    } else {
	      var result = {
	        params: params,
	        id: this.parseVideoUrl(url)
	      };
	      result.params = this.parseParameters(params, result);
	      result = this.parseMediaType(result);
	      return result;
	    }
	  };
	  YouTube.prototype.createShortUrl = function (vi, params) {
	    if (!vi.id || vi.mediaType !== this.mediaTypes.VIDEO) {
	      return undefined;
	    }
	    var url = 'https://youtu.be/' + vi.id;
	    if (params.start) {
	      url += '#t=' + params.start;
	    }
	    return url;
	  };
	  YouTube.prototype.createLongUrl = function (vi, params) {
	    var url = '';
	    var startTime = params.start;
	    delete params.start;
	    if (vi.mediaType === this.mediaTypes.CHANNEL) {
	      if (vi.id) {
	        url += 'https://www.youtube.com/channel/' + vi.id;
	      } else if (vi.name) {
	        url += 'https://www.youtube.com/c/' + vi.name;
	      } else {
	        return undefined;
	      }
	    } else if (vi.mediaType === this.mediaTypes.PLAYLIST && vi.list) {
	      params.feature = 'share';
	      url += 'https://www.youtube.com/playlist';
	    } else if (vi.mediaType === this.mediaTypes.VIDEO && vi.id) {
	      params.v = vi.id;
	      url += 'https://www.youtube.com/watch';
	    } else if (vi.mediaType === this.mediaTypes.SHARE && vi.id) {
	      params.ci = vi.id;
	      url += 'https://www.youtube.com/shared';
	    } else {
	      return undefined;
	    }
	    if (vi.list) {
	      params.list = vi.list;
	    }
	    url += combineParams(params);
	    if (vi.mediaType !== this.mediaTypes.PLAYLIST && startTime) {
	      url += '#t=' + startTime;
	    }
	    return url;
	  };
	  YouTube.prototype.createEmbedUrl = function (vi, params) {
	    var url = 'https://www.youtube.com/embed';
	    if (vi.mediaType === this.mediaTypes.PLAYLIST && vi.list) {
	      params.listType = 'playlist';
	    } else if (vi.mediaType === this.mediaTypes.VIDEO && vi.id) {
	      url += '/' + vi.id;
	      //loop hack
	      if (params.loop === '1') {
	        params.playlist = vi.id;
	      }
	    } else {
	      return undefined;
	    }
	    if (vi.list) {
	      params.list = vi.list;
	    }
	    url += combineParams(params);
	    return url;
	  };
	  YouTube.prototype.createImageUrl = function (baseUrl, vi, params) {
	    if (!vi.id || vi.mediaType !== this.mediaTypes.VIDEO) {
	      return undefined;
	    }
	    var url = baseUrl + vi.id + '/';
	    var quality = params.imageQuality || this.defaultImageQuality;
	    return url + quality + '.jpg';
	  };
	  YouTube.prototype.createShortImageUrl = function (vi, params) {
	    return this.createImageUrl('https://i.ytimg.com/vi/', vi, params);
	  };
	  YouTube.prototype.createLongImageUrl = function (vi, params) {
	    return this.createImageUrl('https://img.youtube.com/vi/', vi, params);
	  };
	  requireBase().bind(new YouTube());
	  return youtube;
	}

	var soundcloud;
	var hasRequiredSoundcloud;
	function requireSoundcloud() {
	  if (hasRequiredSoundcloud) return soundcloud;
	  hasRequiredSoundcloud = 1;
	  var _require$$ = requireUtil(),
	    combineParams = _require$$.combineParams,
	    getTime = _require$$.getTime;
	  function SoundCloud() {
	    this.provider = 'soundcloud';
	    this.defaultFormat = 'long';
	    this.formats = {
	      "long": this.createLongUrl,
	      embed: this.createEmbedUrl
	    };
	    this.mediaTypes = {
	      TRACK: 'track',
	      PLAYLIST: 'playlist',
	      APITRACK: 'apitrack',
	      APIPLAYLIST: 'apiplaylist'
	    };
	  }
	  soundcloud = SoundCloud;
	  SoundCloud.prototype.parseUrl = function (url, result) {
	    var match = url.match(/(?:m\.)?soundcloud\.com\/(?:([\w-]+)\/(sets\/)?)([\w-]+)/i);
	    if (!match) {
	      return result;
	    }
	    result.channel = match[1];
	    if (match[1] === 'playlists' || match[2]) {
	      //playlist
	      result.list = match[3];
	    } else {
	      //track
	      result.id = match[3];
	    }
	    return result;
	  };
	  SoundCloud.prototype.parseParameters = function (params) {
	    if (params.t) {
	      params.start = getTime(params.t);
	      delete params.t;
	    }
	    return params;
	  };
	  SoundCloud.prototype.parseMediaType = function (result) {
	    if (result.id) {
	      if (result.channel === 'tracks') {
	        delete result.channel;
	        delete result.params.url;
	        result.mediaType = this.mediaTypes.APITRACK;
	      } else {
	        result.mediaType = this.mediaTypes.TRACK;
	      }
	    }
	    if (result.list) {
	      if (result.channel === 'playlists') {
	        delete result.channel;
	        delete result.params.url;
	        result.mediaType = this.mediaTypes.APIPLAYLIST;
	      } else {
	        result.mediaType = this.mediaTypes.PLAYLIST;
	      }
	    }
	    return result;
	  };
	  SoundCloud.prototype.parse = function (url, params) {
	    var result = {};
	    result = this.parseUrl(url, result);
	    result.params = this.parseParameters(params);
	    result = this.parseMediaType(result);
	    if (!result.id && !result.list) {
	      return undefined;
	    }
	    return result;
	  };
	  SoundCloud.prototype.createLongUrl = function (vi, params) {
	    var url = '';
	    var startTime = params.start;
	    delete params.start;
	    if (vi.mediaType === this.mediaTypes.TRACK && vi.id && vi.channel) {
	      url = 'https://soundcloud.com/' + vi.channel + '/' + vi.id;
	    } else if (vi.mediaType === this.mediaTypes.PLAYLIST && vi.list && vi.channel) {
	      url = 'https://soundcloud.com/' + vi.channel + '/sets/' + vi.list;
	    } else if (vi.mediaType === this.mediaTypes.APITRACK && vi.id) {
	      url = 'https://api.soundcloud.com/tracks/' + vi.id;
	    } else if (vi.mediaType === this.mediaTypes.APIPLAYLIST && vi.list) {
	      url = 'https://api.soundcloud.com/playlists/' + vi.list;
	    } else {
	      return undefined;
	    }
	    url += combineParams(params);
	    if (startTime) {
	      url += '#t=' + startTime;
	    }
	    return url;
	  };
	  SoundCloud.prototype.createEmbedUrl = function (vi, params) {
	    var url = 'https://w.soundcloud.com/player/';
	    delete params.start;
	    if (vi.mediaType === this.mediaTypes.APITRACK && vi.id) {
	      params.url = 'https%3A//api.soundcloud.com/tracks/' + vi.id;
	    } else if (vi.mediaType === this.mediaTypes.APIPLAYLIST && vi.list) {
	      params.url = 'https%3A//api.soundcloud.com/playlists/' + vi.list;
	    } else {
	      return undefined;
	    }
	    url += combineParams(params);
	    return url;
	  };
	  requireBase().bind(new SoundCloud());
	  return soundcloud;
	}

	var teachertube;
	var hasRequiredTeachertube;
	function requireTeachertube() {
	  if (hasRequiredTeachertube) return teachertube;
	  hasRequiredTeachertube = 1;
	  var _require$$ = requireUtil(),
	    combineParams = _require$$.combineParams;
	  function TeacherTube() {
	    this.provider = 'teachertube';
	    this.alternatives = [];
	    this.defaultFormat = 'long';
	    this.formats = {
	      "long": this.createLongUrl,
	      embed: this.createEmbedUrl
	    };
	    this.mediaTypes = {
	      VIDEO: 'video',
	      AUDIO: 'audio',
	      DOCUMENT: 'document',
	      CHANNEL: 'channel',
	      COLLECTION: 'collection',
	      GROUP: 'group'
	    };
	  }
	  teachertube = TeacherTube;
	  TeacherTube.prototype.parse = function (url, params) {
	    var result = {};
	    result.list = this.parsePlaylist(params);
	    result.params = params;
	    var match = url.match(/\/(audio|video|document|user\/channel|collection|group)\/(?:[\w-]+-)?(\w+)/);
	    if (!match) {
	      return undefined;
	    }
	    result.mediaType = this.parseMediaType(match[1]);
	    result.id = match[2];
	    return result;
	  };
	  TeacherTube.prototype.parsePlaylist = function (params) {
	    if (params['playlist-id']) {
	      var list = params['playlist-id'];
	      delete params['playlist-id'];
	      return list;
	    }
	    return undefined;
	  };
	  TeacherTube.prototype.parseMediaType = function (mediaTypeMatch) {
	    switch (mediaTypeMatch) {
	      case 'audio':
	        return this.mediaTypes.AUDIO;
	      case 'video':
	        return this.mediaTypes.VIDEO;
	      case 'document':
	        return this.mediaTypes.DOCUMENT;
	      case 'user/channel':
	        return this.mediaTypes.CHANNEL;
	      case 'collection':
	        return this.mediaTypes.COLLECTION;
	      case 'group':
	        return this.mediaTypes.GROUP;
	    }
	  };
	  TeacherTube.prototype.createLongUrl = function (vi, params) {
	    if (!vi.id) {
	      return undefined;
	    }
	    var url = 'https://www.teachertube.com/';
	    if (vi.list) {
	      params['playlist-id'] = vi.list;
	    }
	    if (vi.mediaType === this.mediaTypes.CHANNEL) {
	      url += 'user/channel/';
	    } else {
	      url += vi.mediaType + '/';
	    }
	    url += vi.id;
	    url += combineParams(params);
	    return url;
	  };
	  TeacherTube.prototype.createEmbedUrl = function (vi, params) {
	    if (!vi.id) {
	      return undefined;
	    }
	    var url = 'https://www.teachertube.com/embed/';
	    if (vi.mediaType === this.mediaTypes.VIDEO || vi.mediaType === this.mediaTypes.AUDIO) {
	      url += vi.mediaType + '/' + vi.id;
	    } else {
	      return undefined;
	    }
	    url += combineParams(params);
	    return url;
	  };
	  requireBase().bind(new TeacherTube());
	  return teachertube;
	}

	var tiktok;
	var hasRequiredTiktok;
	function requireTiktok() {
	  if (hasRequiredTiktok) return tiktok;
	  hasRequiredTiktok = 1;
	  var _require$$ = requireUtil(),
	    combineParams = _require$$.combineParams;
	  function TikTok() {
	    this.provider = 'tiktok';
	    this.defaultFormat = 'long';
	    this.formats = {
	      "long": this.createLongUrl
	    };
	    this.mediaTypes = {
	      VIDEO: 'video'
	    };
	  }
	  tiktok = TikTok;
	  TikTok.prototype.parse = function (url, params) {
	    var result = {
	      params: params,
	      mediaType: this.mediaTypes.VIDEO
	    };
	    var match = url.match(/@([^/]+)\/video\/(\d{19})/);
	    if (!match) {
	      return;
	    }
	    result.channel = match[1];
	    result.id = match[2];
	    return result;
	  };
	  TikTok.prototype.createLongUrl = function (vi, params) {
	    var url = '';
	    if (vi.mediaType === this.mediaTypes.VIDEO && vi.id && vi.channel) {
	      url += "https://www.tiktok.com/@".concat(vi.channel, "/video/").concat(vi.id);
	    } else {
	      return undefined;
	    }
	    url += combineParams(params);
	    return url;
	  };
	  requireBase().bind(new TikTok());
	  return tiktok;
	}

	var voomly;
	var hasRequiredVoomly;
	function requireVoomly() {
	  if (hasRequiredVoomly) return voomly;
	  hasRequiredVoomly = 1;
	  var _require$$ = requireUtil(),
	    combineParams = _require$$.combineParams;
	  function Voomly() {
	    this.provider = 'voomly';
	    this.defaultFormat = 'long';
	    this.formats = {
	      "long": this.createLongUrl
	    };
	    this.mediaTypes = {
	      VIDEO: 'video'
	    };
	  }
	  voomly = Voomly;
	  Voomly.prototype.parseUrl = function (url) {
	    var match = url.match(/(?:v|embed)\/([\w-]+)/i);
	    return match ? match[1] : undefined;
	  };
	  Voomly.prototype.parse = function (url, params) {
	    var result = {
	      mediaType: this.mediaTypes.VIDEO,
	      params: params,
	      id: this.parseUrl(url)
	    };
	    return result.id ? result : undefined;
	  };
	  Voomly.prototype.createUrl = function (baseUrl, vi, params) {
	    if (!vi.id || vi.mediaType !== this.mediaTypes.VIDEO) {
	      return undefined;
	    }
	    var url = baseUrl + vi.id;
	    url += combineParams(params);
	    return url;
	  };
	  Voomly.prototype.createLongUrl = function (vi, params) {
	    return this.createUrl('https://share.voomly.com/v/', vi, params);
	  };
	  requireBase().bind(new Voomly());
	  return voomly;
	}

	var spotlightr;
	var hasRequiredSpotlightr;
	function requireSpotlightr() {
	  if (hasRequiredSpotlightr) return spotlightr;
	  hasRequiredSpotlightr = 1;
	  var _require$$ = requireUtil(),
	    combineParams = _require$$.combineParams;
	  function Spotlightr() {
	    this.provider = 'spotlightr';
	    this.defaultFormat = 'long';
	    this.formats = {
	      "long": this.createLongUrl
	    };
	    this.mediaTypes = {
	      VIDEO: 'video'
	    };
	  }
	  spotlightr = Spotlightr;
	  Spotlightr.prototype.parseUrl = function (url) {
	    var match = url.match(/(?:watch|embed)\/([a-zA-Z\d]+)/i);
	    //var match = url.match(/(?:\/(\d+))?\/watch(?:\/.*?)?\/(\d+)/i);
	    return match ? match[1] : undefined;
	  };
	  Spotlightr.prototype.parse = function (url, params) {
	    var result = {
	      mediaType: this.mediaTypes.VIDEO,
	      params: params,
	      id: this.parseUrl(url)
	    };
	    return result.id ? result : undefined;
	  };
	  Spotlightr.prototype.createUrl = function (baseUrl, vi, params) {
	    if (!vi.id || vi.mediaType !== this.mediaTypes.VIDEO) {
	      return undefined;
	    }
	    var url = baseUrl + vi.id;
	    url += combineParams(params);
	    return url;
	  };
	  Spotlightr.prototype.createLongUrl = function (vi, params) {
	    return this.createUrl('https://videos.spotlightr.com/watch/', vi, params);
	  };
	  requireBase().bind(new Spotlightr());
	  return spotlightr;
	}

	var sproutvideo;
	var hasRequiredSproutvideo;
	function requireSproutvideo() {
	  if (hasRequiredSproutvideo) return sproutvideo;
	  hasRequiredSproutvideo = 1;
	  var _require$$ = requireUtil(),
	    combineParams = _require$$.combineParams;
	  function SproutVideo() {
	    this.provider = 'sproutvideo';
	    this.alternatives = ['vids'];
	    this.defaultFormat = 'long';
	    this.formats = {
	      "long": this.createLongUrl,
	      embed: this.createEmbedUrl
	    };
	    this.mediaTypes = {
	      VIDEO: 'video'
	    };
	  }
	  sproutvideo = SproutVideo;
	  SproutVideo.prototype.parseEmbedUrl = function (url) {
	    var match = url.match(/(?:embed|file)\/([a-zA-Z0-9]+)\/([a-zA-Z0-9]+)/i);
	    if (!match) {
	      return undefined;
	    }
	    return {
	      id: match[1],
	      token: match[2]
	    };
	  };
	  SproutVideo.prototype.parseShareUrl = function (url) {
	    var match = url.match(/(?:https?:\/\/)?([^/]+\.vids\.io)\/videos\/([a-zA-Z0-9]+)(?:\/([\w-]+))?/i);
	    if (!match) {
	      return undefined;
	    }
	    var result = {
	      host: match[1],
	      id: match[2]
	    };
	    if (match[3]) {
	      result.slug = match[3];
	    }
	    return result;
	  };
	  SproutVideo.prototype.parse = function (url, params) {
	    var parsed = this.parseEmbedUrl(url) || this.parseShareUrl(url);
	    if (!parsed) {
	      return undefined;
	    }
	    var result = {
	      mediaType: this.mediaTypes.VIDEO,
	      params: params,
	      id: parsed.id
	    };
	    if (parsed.token) {
	      result.token = parsed.token;
	    }
	    if (parsed.host) {
	      result.host = parsed.host;
	    }
	    if (parsed.slug) {
	      result.slug = parsed.slug;
	    }
	    return result;
	  };
	  SproutVideo.prototype.createEmbedUrl = function (vi, params) {
	    if (!vi.id || !vi.token || vi.mediaType !== this.mediaTypes.VIDEO) {
	      return undefined;
	    }
	    var url = 'https://videos.sproutvideo.com/embed/' + vi.id + '/' + vi.token;
	    url += combineParams(params);
	    return url;
	  };
	  SproutVideo.prototype.createLongUrl = function (vi, params) {
	    if (vi.host && vi.id && vi.mediaType === this.mediaTypes.VIDEO) {
	      var url = 'https://' + vi.host + '/videos/' + vi.id;
	      if (vi.slug) {
	        url += '/' + vi.slug;
	      }
	      url += combineParams(params);
	      return url;
	    }
	    return this.createEmbedUrl(vi, params);
	  };
	  requireBase().bind(new SproutVideo());
	  return sproutvideo;
	}

	var bunny;
	var hasRequiredBunny;
	function requireBunny() {
	  if (hasRequiredBunny) return bunny;
	  hasRequiredBunny = 1;
	  var _require$$ = requireUtil(),
	    combineParams = _require$$.combineParams;
	  function Bunny() {
	    this.provider = 'bunny';
	    this.alternatives = ['bunnycdn', 'mediadelivery'];
	    this.defaultFormat = 'long';
	    this.formats = {
	      "long": this.createLongUrl
	    };
	    this.mediaTypes = {
	      VIDEO: 'video'
	    };
	  }
	  bunny = Bunny;
	  Bunny.prototype.parse = function (url, params) {
	    var match = url.match(/(?:play|embed)\/([a-zA-Z\d]+)\/([\w-]+)/i);
	    if (!match) {
	      return undefined;
	    }
	    var result = {
	      mediaType: this.mediaTypes.VIDEO,
	      params: params,
	      library: match[1],
	      id: match[2]
	    };
	    return result.id ? result : undefined;
	  };
	  Bunny.prototype.createUrl = function (baseUrl, vi, params) {
	    if (!vi.id || vi.mediaType !== this.mediaTypes.VIDEO) {
	      return undefined;
	    }
	    var url = baseUrl + vi.library + '/' + vi.id;
	    url += combineParams(params);
	    return url;
	  };
	  Bunny.prototype.createLongUrl = function (vi, params) {
	    return this.createUrl('https://iframe.mediadelivery.net/embed/', vi, params);
	  };
	  requireBase().bind(new Bunny());
	  return bunny;
	}

	var canva;
	var hasRequiredCanva;
	function requireCanva() {
	  if (hasRequiredCanva) return canva;
	  hasRequiredCanva = 1;
	  var _require$$ = requireUtil(),
	    combineParams = _require$$.combineParams;
	  function Canva() {
	    this.provider = 'canva';
	    this.defaultFormat = 'long';
	    this.formats = {
	      "long": this.createLongUrl
	    };
	    this.mediaTypes = {
	      VIDEO: 'video'
	    };
	  }
	  canva = Canva;
	  Canva.prototype.parse = function (url, params) {
	    var match = url.match(/\/design\/(.+)\/watch/);
	    if (!match) {
	      return undefined;
	    }
	    var result = {
	      mediaType: this.mediaTypes.VIDEO,
	      params: params,
	      id: match[1]
	    };
	    return result.id ? result : undefined;
	  };
	  Canva.prototype.createUrl = function (baseUrl, vi, params) {
	    if (!vi.id || vi.mediaType !== this.mediaTypes.VIDEO) {
	      return undefined;
	    }
	    var url = baseUrl + vi.id + '/watch';
	    url += combineParams(params);
	    return url;
	  };
	  Canva.prototype.createLongUrl = function (vi, params) {
	    return this.createUrl('https://www.canva.com/design/', vi, params);
	  };
	  requireBase().bind(new Canva());
	  return canva;
	}

	var cloudflarestream;
	var hasRequiredCloudflarestream;
	function requireCloudflarestream() {
	  if (hasRequiredCloudflarestream) return cloudflarestream;
	  hasRequiredCloudflarestream = 1;
	  var _require$$ = requireUtil(),
	    combineParams = _require$$.combineParams;
	  function CloudflareStream() {
	    this.provider = 'cloudflarestream';
	    this.defaultFormat = 'long';
	    this.formats = {
	      "long": this.createLongUrl,
	      embed: this.createEmbedUrl
	    };
	    this.mediaTypes = {
	      VIDEO: 'video'
	    };
	  }
	  cloudflarestream = CloudflareStream;
	  CloudflareStream.prototype.parseUrl = function (url) {
	    // Match *.cloudflarestream.com/{32-char-hex-id} or .../id/iframe
	    var match = url.match(/(?:https?:\/\/)?([^/]+\.cloudflarestream\.com)\/([a-f0-9]{32})(?:\/iframe)?/i);
	    if (!match) {
	      return undefined;
	    }
	    return {
	      host: match[1],
	      id: match[2]
	    };
	  };
	  CloudflareStream.prototype.parse = function (url, params) {
	    var parsed = this.parseUrl(url);
	    if (!parsed) {
	      return undefined;
	    }
	    return {
	      mediaType: this.mediaTypes.VIDEO,
	      params: params,
	      id: parsed.id,
	      host: parsed.host
	    };
	  };
	  CloudflareStream.prototype.createUrl = function (pathSuffix, vi, params) {
	    if (!vi.id || vi.mediaType !== this.mediaTypes.VIDEO || !vi.host) {
	      return undefined;
	    }
	    var url = 'https://' + vi.host + '/' + vi.id + pathSuffix;
	    url += combineParams(params);
	    return url;
	  };
	  CloudflareStream.prototype.createLongUrl = function (vi, params) {
	    return this.createUrl('', vi, params);
	  };
	  CloudflareStream.prototype.createEmbedUrl = function (vi, params) {
	    return this.createUrl('/iframe', vi, params);
	  };
	  requireBase().bind(new CloudflareStream());
	  return cloudflarestream;
	}

	var descript;
	var hasRequiredDescript;
	function requireDescript() {
	  if (hasRequiredDescript) return descript;
	  hasRequiredDescript = 1;
	  var _require$$ = requireUtil(),
	    combineParams = _require$$.combineParams;
	  function Descript() {
	    this.provider = 'descript';
	    this.defaultFormat = 'long';
	    this.formats = {
	      "long": this.createLongUrl
	    };
	    this.mediaTypes = {
	      VIDEO: 'video'
	    };
	  }
	  descript = Descript;
	  Descript.prototype.parse = function (url, params) {
	    var match = url.match(/(?:view|embed)\/([\w-]+)/i);
	    if (!match) {
	      return undefined;
	    }
	    var result = {
	      mediaType: this.mediaTypes.VIDEO,
	      params: params,
	      id: match[1]
	    };
	    return result.id ? result : undefined;
	  };
	  Descript.prototype.createUrl = function (baseUrl, vi, params) {
	    if (!vi.id || vi.mediaType !== this.mediaTypes.VIDEO) {
	      return undefined;
	    }
	    var url = baseUrl + vi.id;
	    url += combineParams(params);
	    return url;
	  };
	  Descript.prototype.createLongUrl = function (vi, params) {
	    return this.createUrl('https://share.descript.com/embed/', vi, params);
	  };
	  requireBase().bind(new Descript());
	  return descript;
	}

	var ted;
	var hasRequiredTed;
	function requireTed() {
	  if (hasRequiredTed) return ted;
	  hasRequiredTed = 1;
	  var _require$$ = requireUtil(),
	    combineParams = _require$$.combineParams;
	  function Ted() {
	    this.provider = 'ted';
	    this.formats = {
	      "long": this.createLongUrl,
	      embed: this.createEmbedUrl
	    };
	    this.mediaTypes = {
	      VIDEO: 'video',
	      PLAYLIST: 'playlist'
	    };
	  }
	  ted = Ted;
	  Ted.prototype.parseUrl = function (url, result) {
	    var match = url.match(/\/(talks|playlists\/(\d+))\/([\w-]+)/i);
	    var channel = match ? match[1] : undefined;
	    if (!channel) {
	      return result;
	    }
	    result.channel = channel.split('/')[0];
	    result.id = match[3];
	    if (result.channel === 'playlists') {
	      result.list = match[2];
	    }
	    return result;
	  };
	  Ted.prototype.parseMediaType = function (result) {
	    if (result.id && result.channel === 'playlists') {
	      delete result.channel;
	      result.mediaType = this.mediaTypes.PLAYLIST;
	    }
	    if (result.id && result.channel === 'talks') {
	      delete result.channel;
	      result.mediaType = this.mediaTypes.VIDEO;
	    }
	    return result;
	  };
	  Ted.prototype.parse = function (url, params) {
	    var result = {
	      params: params
	    };
	    result = this.parseUrl(url, result);
	    result = this.parseMediaType(result);
	    if (!result.id) {
	      return undefined;
	    }
	    return result;
	  };
	  Ted.prototype.createLongUrl = function (vi, params) {
	    var url = '';
	    if (vi.mediaType === this.mediaTypes.VIDEO && vi.id) {
	      url += 'https://ted.com/talks/' + vi.id;
	    } else if (vi.mediaType === this.mediaTypes.PLAYLIST && vi.id) {
	      url += 'https://ted.com/playlists/' + vi.list + '/' + vi.id;
	    } else {
	      return undefined;
	    }
	    url += combineParams(params);
	    return url;
	  };
	  Ted.prototype.createEmbedUrl = function (vi, params) {
	    var url = 'https://embed.ted.com/';
	    if (vi.mediaType === this.mediaTypes.PLAYLIST && vi.id) {
	      url += 'playlists/' + vi.list + '/' + vi.id;
	    } else if (vi.mediaType === this.mediaTypes.VIDEO && vi.id) {
	      url += 'talks/' + vi.id;
	    } else {
	      return undefined;
	    }
	    url += combineParams(params);
	    return url;
	  };
	  requireBase().bind(new Ted());
	  return ted;
	}

	var facebook;
	var hasRequiredFacebook;
	function requireFacebook() {
	  if (hasRequiredFacebook) return facebook;
	  hasRequiredFacebook = 1;
	  var _require$$ = requireUtil(),
	    combineParams = _require$$.combineParams;
	  function Facebook() {
	    this.provider = 'facebook';
	    this.alternatives = [];
	    this.defaultFormat = 'long';
	    this.formats = {
	      "long": this.createLongUrl,
	      watch: this.createWatchUrl
	    };
	    this.mediaTypes = {
	      VIDEO: 'video'
	    };
	  }
	  facebook = Facebook;
	  Facebook.prototype.parse = function (url, params) {
	    var result = {
	      params: params,
	      mediaType: this.mediaTypes.VIDEO
	    };
	    var match = url.match(/(?:\/(\d+))?\/videos(?:\/.*?)?\/(\d+)/i);
	    if (match) {
	      if (match[1]) {
	        result.pageId = match[1];
	      }
	      result.id = match[2];
	    }
	    if (params.v && !result.id) {
	      result.id = params.v;
	      delete params.v;
	      result.params = params;
	    }
	    if (!result.id) {
	      return undefined;
	    }
	    return result;
	  };
	  Facebook.prototype.createWatchUrl = function (vi, params) {
	    var url = 'https://facebook.com/watch/';
	    if (vi.mediaType !== this.mediaTypes.VIDEO || !vi.id) {
	      return undefined;
	    }
	    params = {
	      v: vi.id
	    };
	    url += combineParams(params);
	    return url;
	  };
	  Facebook.prototype.createLongUrl = function (vi, params) {
	    var url = 'https://facebook.com/';
	    if (vi.pageId) {
	      url += vi.pageId;
	    } else {
	      return undefined;
	    }
	    if (vi.mediaType === this.mediaTypes.VIDEO && vi.id) {
	      url += '/videos/' + vi.id;
	    } else {
	      return undefined;
	    }
	    url += combineParams(params);
	    return url;
	  };
	  requireBase().bind(new Facebook());
	  return facebook;
	}

	var bigcommand;
	var hasRequiredBigcommand;
	function requireBigcommand() {
	  if (hasRequiredBigcommand) return bigcommand;
	  hasRequiredBigcommand = 1;
	  var _require$$ = requireUtil(),
	    combineParams = _require$$.combineParams;
	  function Bigcommand() {
	    this.provider = 'bigcommand';
	    this.defaultFormat = 'long';
	    this.formats = {
	      "long": this.createLongUrl
	    };
	    this.mediaTypes = {
	      VIDEO: 'video'
	    };
	  }
	  bigcommand = Bigcommand;
	  Bigcommand.prototype.parse = function (url, params) {
	    var match = url.match(/(?:watch)\/([\w-]+)/i);
	    if (!match) {
	      return undefined;
	    }
	    var result = {
	      mediaType: this.mediaTypes.VIDEO,
	      params: params,
	      id: match[1]
	    };
	    return result.id ? result : undefined;
	  };
	  Bigcommand.prototype.createUrl = function (baseUrl, vi, params) {
	    if (!vi.id || vi.mediaType !== this.mediaTypes.VIDEO) {
	      return undefined;
	    }
	    var url = baseUrl + vi.id;
	    url += combineParams(params);
	    return url;
	  };
	  Bigcommand.prototype.createLongUrl = function (vi, params) {
	    return this.createUrl('https://adilo.bigcommand.com/watch/', vi, params);
	  };
	  requireBase().bind(new Bigcommand());
	  return bigcommand;
	}

	var brightcove;
	var hasRequiredBrightcove;
	function requireBrightcove() {
	  if (hasRequiredBrightcove) return brightcove;
	  hasRequiredBrightcove = 1;
	  var _require$$ = requireUtil(),
	    combineParams = _require$$.combineParams;
	  function Brightcove() {
	    this.provider = 'brightcove';
	    this.defaultFormat = 'long';
	    this.formats = {
	      "long": this.createLongUrl
	    };
	    this.mediaTypes = {
	      VIDEO: 'video'
	    };
	  }
	  brightcove = Brightcove;
	  Brightcove.prototype.parse = function (url, params) {
	    var match = url.match(/(\d+)\/(\w+)_(\w+)+\/index.html\?videoId=(\d+)/);
	    if (!match) {
	      return undefined;
	    }
	    var result = {
	      mediaType: this.mediaTypes.VIDEO,
	      params: params,
	      library: match[1],
	      player: match[2],
	      embed: match[3],
	      id: match[4]
	    };
	    return result.id ? result : undefined;
	  };
	  Brightcove.prototype.createUrl = function (baseUrl, vi, params) {
	    if (!vi.id || vi.mediaType !== this.mediaTypes.VIDEO) {
	      return undefined;
	    }
	    var url = baseUrl + vi.library + '/' + vi.player + '_' + vi.embed + '/index.html';
	    url += combineParams(params);
	    return url;
	  };
	  Brightcove.prototype.createLongUrl = function (vi, params) {
	    return this.createUrl('https://players.brightcove.net/', vi, params);
	  };
	  requireBase().bind(new Brightcove());
	  return brightcove;
	}

	var googledrive;
	var hasRequiredGoogledrive;
	function requireGoogledrive() {
	  if (hasRequiredGoogledrive) return googledrive;
	  hasRequiredGoogledrive = 1;
	  var _require$$ = requireUtil(),
	    combineParams = _require$$.combineParams;
	  function GoogleDrive() {
	    this.provider = 'google';
	    this.defaultFormat = 'long';
	    this.formats = {
	      "long": this.createLongUrl
	    };
	    this.mediaTypes = {
	      VIDEO: 'video'
	    };
	  }
	  googledrive = GoogleDrive;
	  GoogleDrive.prototype.parseUrl = function (url) {
	    var match = url.match(/\/d\/([\w-]+)/);
	    return match ? match[1] : undefined;
	  };
	  GoogleDrive.prototype.parse = function (url, params) {
	    var result = {
	      mediaType: this.mediaTypes.VIDEO,
	      params: params,
	      id: this.parseUrl(url)
	    };
	    return result.id ? result : undefined;
	  };
	  GoogleDrive.prototype.createUrl = function (baseUrl, vi, params) {
	    if (!vi.id || vi.mediaType !== this.mediaTypes.VIDEO) {
	      return undefined;
	    }
	    var url = baseUrl + vi.id + '/preview';
	    url += combineParams(params);
	    return url;
	  };
	  GoogleDrive.prototype.createLongUrl = function (vi, params) {
	    return this.createUrl('https://drive.google.com/file/d/', vi, params);
	  };
	  requireBase().bind(new GoogleDrive());
	  return googledrive;
	}

	var groove;
	var hasRequiredGroove;
	function requireGroove() {
	  if (hasRequiredGroove) return groove;
	  hasRequiredGroove = 1;
	  var _require$$ = requireUtil(),
	    combineParams = _require$$.combineParams;
	  function Groove() {
	    this.provider = 'groove';
	    this.defaultFormat = 'long';
	    this.formats = {
	      "long": this.createLongUrl
	    };
	    this.mediaTypes = {
	      VIDEO: 'video'
	    };
	  }
	  groove = Groove;
	  Groove.prototype.parse = function (url, params) {
	    var match = url.match(/(?:videopage)\/([\w-]+)\/([\w-]+)/i);
	    if (!match) {
	      return undefined;
	    }
	    var result = {
	      mediaType: this.mediaTypes.VIDEO,
	      params: params,
	      library: match[1],
	      id: match[2]
	    };
	    return result.id ? result : undefined;
	  };
	  Groove.prototype.createUrl = function (baseUrl, vi, params) {
	    if (!vi.id || vi.mediaType !== this.mediaTypes.VIDEO) {
	      return undefined;
	    }
	    var url = baseUrl + vi.library + '/' + vi.id;
	    url += combineParams(params);
	    return url;
	  };
	  Groove.prototype.createLongUrl = function (vi, params) {
	    return this.createUrl('https://app.groove.cm/groovevideo/videopage/', vi, params);
	  };
	  requireBase().bind(new Groove());
	  return groove;
	}

	var gumlet;
	var hasRequiredGumlet;
	function requireGumlet() {
	  if (hasRequiredGumlet) return gumlet;
	  hasRequiredGumlet = 1;
	  var _require$$ = requireUtil(),
	    combineParams = _require$$.combineParams;
	  function Gumlet() {
	    this.provider = 'gumlet';
	    this.defaultFormat = 'long';
	    this.formats = {
	      "long": this.createLongUrl,
	      embed: this.createEmbedUrl
	    };
	    this.mediaTypes = {
	      VIDEO: 'video'
	    };
	  }
	  gumlet = Gumlet;
	  Gumlet.prototype.parseUrl = function (url) {
	    var match = url.match(/(?:watch|embed)\/([\w]+)/i);
	    return match ? match[1] : undefined;
	  };
	  Gumlet.prototype.parse = function (url, params) {
	    var result = {
	      mediaType: this.mediaTypes.VIDEO,
	      params: params,
	      id: this.parseUrl(url)
	    };
	    return result.id ? result : undefined;
	  };
	  Gumlet.prototype.createUrl = function (baseUrl, vi, params) {
	    if (!vi.id || vi.mediaType !== this.mediaTypes.VIDEO) {
	      return undefined;
	    }
	    var url = baseUrl + vi.id;
	    url += combineParams(params);
	    return url;
	  };
	  Gumlet.prototype.createLongUrl = function (vi, params) {
	    return this.createUrl('https://gumlet.tv/watch/', vi, params);
	  };
	  Gumlet.prototype.createEmbedUrl = function (vi, params) {
	    return this.createUrl('https://play.gumlet.io/embed/', vi, params);
	  };
	  requireBase().bind(new Gumlet());
	  return gumlet;
	}

	var heygen;
	var hasRequiredHeygen;
	function requireHeygen() {
	  if (hasRequiredHeygen) return heygen;
	  hasRequiredHeygen = 1;
	  var _require$$ = requireUtil(),
	    combineParams = _require$$.combineParams;
	  function HeyGen() {
	    this.provider = 'heygen';
	    this.defaultFormat = 'long';
	    this.formats = {
	      "long": this.createLongUrl,
	      embed: this.createEmbedUrl
	    };
	    this.mediaTypes = {
	      VIDEO: 'video'
	    };
	  }
	  heygen = HeyGen;
	  HeyGen.prototype.parseUrl = function (url) {
	    var match = url.match(/embeds\/([\w-]+)/i);
	    if (match) {
	      return match[1];
	    }
	    match = url.match(/videos\/[\w-]*?([a-f0-9]{32}-[a-z]+)/i);
	    return match ? match[1] : undefined;
	  };
	  HeyGen.prototype.parse = function (url, params) {
	    var result = {
	      mediaType: this.mediaTypes.VIDEO,
	      params: params,
	      id: this.parseUrl(url)
	    };
	    return result.id ? result : undefined;
	  };
	  HeyGen.prototype.createUrl = function (baseUrl, vi, params) {
	    if (!vi.id || vi.mediaType !== this.mediaTypes.VIDEO) {
	      return undefined;
	    }
	    var url = baseUrl + vi.id;
	    url += combineParams(params);
	    return url;
	  };
	  HeyGen.prototype.createLongUrl = function (vi, params) {
	    return this.createUrl('https://app.heygen.com/videos/', vi, params);
	  };
	  HeyGen.prototype.createEmbedUrl = function (vi, params) {
	    return this.createUrl('https://app.heygen.com/embeds/', vi, params);
	  };
	  requireBase().bind(new HeyGen());
	  return heygen;
	}

	var streamable;
	var hasRequiredStreamable;
	function requireStreamable() {
	  if (hasRequiredStreamable) return streamable;
	  hasRequiredStreamable = 1;
	  var _require$$ = requireUtil(),
	    combineParams = _require$$.combineParams;
	  function Streamable() {
	    this.provider = 'streamable';
	    this.defaultFormat = 'long';
	    this.formats = {
	      "long": this.createLongUrl
	    };
	    this.mediaTypes = {
	      VIDEO: 'video'
	    };
	  }
	  streamable = Streamable;
	  Streamable.prototype.parseUrl = function (url) {
	    var match = url.match(/com\/(?:e\/|streamable\/)?([\w-]+)/);
	    //var match = url.match(/(?:\/(\d+))?\/watch(?:\/.*?)?\/(\d+)/i);
	    return match ? match[1] : undefined;
	  };
	  Streamable.prototype.parse = function (url, params) {
	    var result = {
	      mediaType: this.mediaTypes.VIDEO,
	      params: params,
	      id: this.parseUrl(url)
	    };
	    return result.id ? result : undefined;
	  };
	  Streamable.prototype.createUrl = function (baseUrl, vi, params) {
	    if (!vi.id || vi.mediaType !== this.mediaTypes.VIDEO) {
	      return undefined;
	    }
	    var url = baseUrl + vi.id;
	    url += combineParams(params);
	    return url;
	  };
	  Streamable.prototype.createLongUrl = function (vi, params) {
	    return this.createUrl('https://streamable.com/', vi, params);
	  };
	  requireBase().bind(new Streamable());
	  return streamable;
	}

	var screenpal;
	var hasRequiredScreenpal;
	function requireScreenpal() {
	  if (hasRequiredScreenpal) return screenpal;
	  hasRequiredScreenpal = 1;
	  var _require$$ = requireUtil(),
	    combineParams = _require$$.combineParams;
	  function ScreenPal() {
	    this.provider = 'screenpal';
	    this.defaultFormat = 'long';
	    this.formats = {
	      "long": this.createLongUrl,
	      embed: this.createEmbedUrl
	    };
	    this.mediaTypes = {
	      VIDEO: 'video'
	    };
	  }
	  screenpal = ScreenPal;
	  ScreenPal.prototype.parseUrl = function (url) {
	    var match = url.match(/watch\/([\w-]+)/i);
	    return match ? match[1] : undefined;
	  };
	  ScreenPal.prototype.parse = function (url, params) {
	    var result = {
	      mediaType: this.mediaTypes.VIDEO,
	      params: params,
	      id: this.parseUrl(url)
	    };
	    return result.id ? result : undefined;
	  };
	  ScreenPal.prototype.createUrl = function (baseUrl, vi, params) {
	    if (!vi.id || vi.mediaType !== this.mediaTypes.VIDEO) {
	      return undefined;
	    }
	    var url = baseUrl + vi.id;
	    url += combineParams(params);
	    return url;
	  };
	  ScreenPal.prototype.createLongUrl = function (vi, params) {
	    return this.createUrl('https://go.screenpal.com/watch/', vi, params);
	  };
	  ScreenPal.prototype.createEmbedUrl = function (vi, params) {
	    return this.createUrl('https://go.screenpal.com/watch/embed/', vi, params);
	  };
	  requireBase().bind(new ScreenPal());
	  return screenpal;
	}

	var searchie;
	var hasRequiredSearchie;
	function requireSearchie() {
	  if (hasRequiredSearchie) return searchie;
	  hasRequiredSearchie = 1;
	  var _require$$ = requireUtil(),
	    combineParams = _require$$.combineParams;
	  function Searchie() {
	    this.provider = 'searchie';
	    this.defaultFormat = 'long';
	    this.formats = {
	      "long": this.createLongUrl
	    };
	    this.mediaTypes = {
	      VIDEO: 'video'
	    };
	  }
	  searchie = Searchie;
	  Searchie.prototype.parseUrl = function (url) {
	    var match = url.match(/(?:watch)\/([\w-]+)/i);
	    return match ? match[1] : undefined;
	  };
	  Searchie.prototype.parse = function (url, params) {
	    var result = {
	      mediaType: this.mediaTypes.VIDEO,
	      params: params,
	      id: this.parseUrl(url)
	    };
	    return result.id ? result : undefined;
	  };
	  Searchie.prototype.createUrl = function (baseUrl, vi, params) {
	    if (!vi.id || vi.mediaType !== this.mediaTypes.VIDEO) {
	      return undefined;
	    }
	    var url = baseUrl + vi.id;
	    url += combineParams(params);
	    return url;
	  };
	  Searchie.prototype.createLongUrl = function (vi, params) {
	    return this.createUrl('https://app.searchie.io/watch/', vi, params);
	  };
	  requireBase().bind(new Searchie());
	  return searchie;
	}

	var tevello;
	var hasRequiredTevello;
	function requireTevello() {
	  if (hasRequiredTevello) return tevello;
	  hasRequiredTevello = 1;
	  var _require$$ = requireUtil(),
	    combineParams = _require$$.combineParams;
	  function Tevello() {
	    this.provider = 'tevello';
	    this.defaultFormat = 'long';
	    this.formats = {
	      "long": this.createLongUrl
	    };
	    this.mediaTypes = {
	      VIDEO: 'video'
	    };
	  }
	  tevello = Tevello;
	  Tevello.prototype.parse = function (url, params) {
	    var match = url.match(/\/([a-zA-Z\d]+)\/([\w-]+)/i);
	    if (!match) {
	      return undefined;
	    }
	    var result = {
	      mediaType: this.mediaTypes.VIDEO,
	      params: params,
	      library: match[1],
	      id: match[2]
	    };
	    return result.id ? result : undefined;
	  };
	  Tevello.prototype.createUrl = function (baseUrl, vi, params) {
	    if (!vi.id || vi.mediaType !== this.mediaTypes.VIDEO) {
	      return undefined;
	    }
	    var url = baseUrl + vi.library + '/' + vi.id;
	    url += combineParams(params);
	    return url;
	  };
	  Tevello.prototype.createLongUrl = function (vi, params) {
	    return this.createUrl('https://video.tevello.com/', vi, params);
	  };
	  requireBase().bind(new Tevello());
	  return tevello;
	}

	var veed;
	var hasRequiredVeed;
	function requireVeed() {
	  if (hasRequiredVeed) return veed;
	  hasRequiredVeed = 1;
	  var _require$$ = requireUtil(),
	    combineParams = _require$$.combineParams;
	  function Veed() {
	    this.provider = 'veed';
	    this.defaultFormat = 'long';
	    this.formats = {
	      "long": this.createLongUrl
	    };
	    this.mediaTypes = {
	      VIDEO: 'video'
	    };
	  }
	  veed = Veed;
	  Veed.prototype.parseUrl = function (url) {
	    var match = url.match(/view\/([\w-]+)/i);
	    return match ? match[1] : undefined;
	  };
	  Veed.prototype.parse = function (url, params) {
	    var result = {
	      mediaType: this.mediaTypes.VIDEO,
	      params: params,
	      id: this.parseUrl(url)
	    };
	    return result.id ? result : undefined;
	  };
	  Veed.prototype.createUrl = function (baseUrl, vi, params) {
	    if (!vi.id || vi.mediaType !== this.mediaTypes.VIDEO) {
	      return undefined;
	    }
	    var url = baseUrl + vi.id;
	    url += combineParams(params);
	    return url;
	  };
	  Veed.prototype.createLongUrl = function (vi, params) {
	    return this.createUrl('https://veed.io/view/', vi, params);
	  };
	  requireBase().bind(new Veed());
	  return veed;
	}

	var lib;
	var hasRequiredLib;
	function requireLib() {
	  if (hasRequiredLib) return lib;
	  hasRequiredLib = 1;
	  var parser = requireBase();
	  requireAllocine();
	  requireCanalplus();
	  requireCoub();
	  requireDailymotion();
	  requireLoom();
	  requireLivid();
	  requireTella();
	  requireTwitch();
	  requireVimeo();
	  requireWistia();
	  requireYouku();
	  requireYoutube();
	  requireSoundcloud();
	  requireTeachertube();
	  requireTiktok();
	  requireVoomly();
	  requireSpotlightr();
	  requireSproutvideo();
	  requireBunny();
	  requireCanva();
	  requireCloudflarestream();
	  requireDescript();
	  requireTed();
	  requireFacebook();
	  requireBigcommand();
	  requireBrightcove();
	  requireGoogledrive();
	  requireGroove();
	  requireGumlet();
	  requireHeygen();
	  requireStreamable();
	  requireScreenpal();
	  requireSearchie();
	  requireTevello();
	  requireVeed();
	  lib = parser;
	  return lib;
	}

	var libExports = requireLib();
	var index = /*@__PURE__*/getDefaultExportFromCjs(libExports);

	return index;

}));
