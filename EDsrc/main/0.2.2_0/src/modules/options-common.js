import { translateLangList } from '../TranslateLangList.js';

// sourceLang: this.store.speechLang.translate_lang
// destLang: this.store.translateLang.code
// service: this.store.settings.finalTranslateService.abbr, this.store.settings.interimTranslateService.abbr
function validateLangService(service, settings){
    if (service?.abbr === "google_script" && !settings.googleScriptApiKey) {
        throw new ValidationError(emptyApiKeyErrorMsg(service.name))
    }
    else if (!service?.abbr || !service?.langCodeField) {
        throw new ValidationError(serviceErrorMsg(service.name))
    }
    else if(!settings.translateLang[service.langCodeField]){
        throw new ValidationError(destLangErrorMsg(settings.translateLang.name, service.name))
    }
    else if(findSourceLang(settings.speechLang)[service.langCodeField] === null) {
        throw new ValidationError(sourceLangErrorMsg(settings.speechLang.name, service.name))   
    }

    function findSourceLang(speechLang){
        const sourceLang = translateLangList.find(translateLang => translateLang.code === speechLang.translate_lang)
        if (!sourceLang)
            throw new ValidationError(langNotFoundErrorMsg(speechLang))
        return sourceLang
    }

    function sourceLangErrorMsg(lang, service){
        return `"${lang}" is not avalibale as source language for ${service}`
    }
    function destLangErrorMsg(lang, service){
        return `"${lang}" is not avalibale as destination language for ${service}`
    }
    function serviceErrorMsg(service){
        return `"${service}" is not avalibale as translation service`
    }
    function langNotFoundErrorMsg(speechLang){
        return `Speech Language "${speechLang.name}" (${speechLang.speech_lang})` +
            ` with corresponding translation language "${speechLang.translate_lang}"` +
            ` is not found in translation languages list`
    }
    function emptyApiKeyErrorMsg(service){
        return `"${service}" must have not empty API key`
    }
}

function ValidationError(message) {
    this.message = message;
    this.name = 'SaveOptionsValidationError';
}

function validateApiKey(str){
    const pattern = /^[a-zA-Z0-9_-]+$/
      return pattern.test(str)
  }

/**********/

async function genHashSha256(){
    let randomBytes = new Uint8Array(32);
    crypto.getRandomValues(randomBytes);
    let hexString = "";
    for (let i = 0; i < randomBytes.length; i++) {
        hexString += randomBytes[i].toString(16).padStart(2, "0");
    }

    return hashSha256(hexString);
}

async function hashSha256(string){
    const utf8 = new TextEncoder().encode(string);
    const hashBuffer = await crypto.subtle.digest('SHA-256', utf8);
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    const hashHex = hashArray
        .map((bytes) => bytes.toString(16).padStart(2, '0'))
        .join('');

    return hashHex;
}

/**********/

async function fetchWithTimeout(resource, options = {}, _timeout = 300000) {
    const { timeout = _timeout } = options;

    const controller = new AbortController();
    const id = setTimeout(() => controller.abort(), timeout);

    const response = await fetch(resource, {
        ...options,
        signal: controller.signal  
    });
    clearTimeout(id);

    return response;
}

async function getAscSortedAvgLatency(arr, pingCounter = 1, isIgnoreFirst = false){
    //arr structure:
    //arr = serverList.map(server=>[server, server.pingURL])

    let serverLatencyArr = []

    for (const server of arr) { 
        if(server[1]){ //take only not null pingURL
          const avgLatency = await calcAvgLatency(server[1], pingCounter, isIgnoreFirst)
          serverLatencyArr.push({server: server[0], latency: avgLatency})
        }
     }

     return sortServerArrAsc(serverLatencyArr)

     function sortServerArrAsc(arr){
      arr.sort((a, b) => {return a.latency - b.latency})

      return arr
    }
}

async function calcAvgLatency(url, pingCounter = 1, isIgnoreFirst = false){
    let responseTimes = [];

    for (let i = 0; i < pingCounter; i++) {
        await fetchAndRecord(url);
    }
    
    if (isIgnoreFirst)
        responseTimes.shift()

    console.log("[ST:PING:info] Average response time: " + average(responseTimes) + " ms");

    return average(responseTimes)

    // Define a function to calculate the average of an array
    function average(arr) { 
        return arr.length && arr.reduce((a, b) => a + b) / arr.length
    }

    // Define a function to fetch a URL and record the response time
    async function fetchAndRecord(url) {
        // Wait till response
        const FETCH_TIMEOUT = 3000
        // No cache
        const init = {
            cache: "no-store"
        }

        // Record the start time
        let startTime = performance.now();

        try {
            const response = await fetchWithTimeout(url, init, FETCH_TIMEOUT);
            // Record the end time
            let endTime = performance.now();

            // Calculate the response time in milliseconds
            let responseTime = endTime - startTime;

            if (response.ok){
                console.log("[ST:PING:info] Response time for:", url, responseTime);
                responseTimes.push(responseTime);
            }
            else {
                throw Error(`Invalid response: ${response.status}, ${url}, ${responseTime}`);
            }

            return response;

        } catch (error) {
            responseTimes.push(FETCH_TIMEOUT)
            console.error('[ST:PING:error] ' + error + " " + url)
        }
    }
}

export { validateLangService, ValidationError as ValidationOptionsError, validateApiKey, 
    genHashSha256, hashSha256,
    getAscSortedAvgLatency, fetchWithTimeout };
