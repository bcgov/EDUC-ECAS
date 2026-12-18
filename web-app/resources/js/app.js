
/**
 * First we will load all of this project's JavaScript dependencies which
 * includes Vue and other libraries. It is a great starting point when
 * building robust, powerful web applications using Vue and Laravel.
 */

require('./bootstrap');


window.Vue = require('vue');
window.Vuex = require('vuex');

import Vue from 'vue'
import Vuex from 'vuex'

/**
 * The following block of code may be used to automatically register your
 * Vue components. It will recursively scan this directory for the Vue
 * components and automatically register them with their "basename".
 *
 * Eg. ./components/DashboardLauncher.vue -> <example-component></example-component>
 */


import VModal from 'vue-js-modal'

Vue.use(Vuex);
Vue.use(VModal, { dynamic: true, injectModalsContainer: true });

const VueUploadComponent = require('vue-upload-component');
Vue.component('file-upload', VueUploadComponent);

Vue.component('DashboardLauncher'       , require('./components/DashboardLauncher.vue').default);
Vue.component('session'                 , require('./components/SessionModal.vue').default);
Vue.component('profile'                 , require('./components/Profile.vue').default);
Vue.component('credentials'             , require('./components/Credentials.vue').default);
Vue.component('contracts'             , require('./components/Contracts.vue').default);

// A global event handler, just a convenient wrapper for Vue's event system
window.Event = new class {
    constructor() {
        this.vue = new Vue();
    }
    fire(event, data = null) {
        this.vue.$emit(event, data)
    }
    listen(event, callback) {
        this.vue.$on(event, callback)
    }
};

const store = new Vuex.Store({
    state: {
        user: {},
        sessions: [],
        assignments: [],
        credentials: [],
    },
    mutations: {
        'SET_USER' (state, user) {
            state.user = user;
        },
        'SET_SESSIONS' (state, sessions) {
            state.sessions = sessions;
        },
        'SET_CREDENTIALS' (state, credentials) {
            state.credentials = credentials;
        },
        'UPDATE_SESSION_STATUS' (state, response) {
            const index = state.sessions.findIndex(session => session.id === response.session_id);
            let session = state.sessions[index];
            session.assignment.status = response.status;
            Vue.set(state.sessions, index, session)
        },
        'SET_ASSIGNMENTS' (state, assignments) {
            state.assignments = assignments;
        },
    },
    getters: {
        getUser: (state) => {
            return state.user
        },
        getSessions: (state) => {
            return state.sessions
        },
        getAssignments: (state) => {
            return state.assignments
        },
        getCredentials: (state) => {
            return state.credentials
        }
    }
});

import { library } from '@fortawesome/fontawesome-svg-core';
import { faTrash } from '@fortawesome/free-solid-svg-icons';
import { faCheck } from '@fortawesome/free-solid-svg-icons';
import { faAngleRight } from '@fortawesome/free-solid-svg-icons';
import { faAngleDown } from '@fortawesome/free-solid-svg-icons';
import { faSearch } from '@fortawesome/free-solid-svg-icons';
import { faSearchLocation } from '@fortawesome/free-solid-svg-icons';
import { faExclamationTriangle } from '@fortawesome/free-solid-svg-icons';
import { faFile } from '@fortawesome/free-regular-svg-icons';
import { faQuestionCircle } from '@fortawesome/free-regular-svg-icons';
import { faFileDownload } from '@fortawesome/free-solid-svg-icons';
import { faFileUpload } from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/vue-fontawesome';
import Keycloak from 'keycloak-js';
import "@bcgov/bootstrap-theme/dist/css/bootstrap-theme.min.css";

library.add(faCheck)
library.add(faTrash)
library.add(faAngleRight)
library.add(faAngleDown)
library.add(faQuestionCircle)
library.add(faSearch)
library.add(faSearchLocation)
library.add(faExclamationTriangle)
library.add(faFile)
library.add(faFileDownload)
library.add(faFileUpload)

Vue.component('font-awesome-icon', FontAwesomeIcon)

Vue.config.productionTip = false;

function tokenInterceptor (keycloak) {
    axios.interceptors.request.use(async config => {
        try {
            await keycloak.updateToken(30);
        } catch (error) {
            keycloak.login();
            return Promise.reject(error);
        }
        config.headers.Authorization = `Bearer ` + keycloak.token ;
        return config
    }, error => {
        //console.log('tokenInterceptor error', error);
        return Promise.reject(error);
    })
}

/**
 * Next, we will create a fresh Vue application instance and attach it to
 * the page. Then, you may begin adding components to this application
 * or customize the JavaScript scaffolding to fit your unique needs.
 */

axios.get('/api/keycloak_config').then(({ data }) => {
    const keycloak = new Keycloak(data);

    keycloak.onTokenExpired = () => {
        keycloak.updateToken(30).catch(() => keycloak.login());
    };
    // fired by the login iframe when the SSO session ends elsewhere
    keycloak.onAuthLogout = () => keycloak.login();

    return keycloak.init({ onLoad: 'login-required' }).then(() => {
        // the login callback can leave `#iss=...` in the address bar, and Keycloak rejects that URL as a post
        // logout redirect for clients that register the exact /Dashboard URL, so always redirect there instead
        keycloak.logoutFn = () => keycloak.logout({ redirectUri: window.location.origin + '/Dashboard' });
        Vue.prototype.$keycloak = keycloak;

        tokenInterceptor(keycloak);
        /* eslint-disable no-new */
        window.vue = new Vue({
            el: '#app',
            store
        });
    });
}).catch(error => {
    console.error('Keycloak initialisation failed', error);
});
