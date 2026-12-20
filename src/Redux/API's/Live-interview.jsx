import axios from 'axios';
import API_URL from '../../env.config';
import axiosRequest from '../../utils/Axios';

const BASE_URL = (API_URL || 'http://localhost:5635/api').trim().replace(/\/+$/, '');

export function handleScheduleLiverInterviewAPI(payload) {
  return axiosRequest(`${BASE_URL}/v1/live-interview/schedule`, 'POST', payload);
}

export function getLiveInterviewsAPI(params = {}) {
  return axios.get(`${BASE_URL}/v1/live-interview`, { params });
}

export function getLiveInterviewAnalyticsAPI(params = {}) {
  return axios.get(`${BASE_URL}/v1/live-interview/analytics`, { params });
}

export function getUserRecordingsAPI() {
  return axios.get(`${BASE_URL}/recordings`);
}

export function getLiveInterviewByIdAPI(id) {
  return axios.get(`${BASE_URL}/v1/live-interview/${id}`);
}

export function getLiveInterviewReportAPI(id) {
  return axios.get(`${BASE_URL}/v1/live-interview/${id}/report`);
}

export function updateLiveInterviewAPI(id, payload) {
  return axiosRequest(`${BASE_URL}/v1/live-interview/${id}`, 'PUT', payload);
}

export function sendLiveInterviewInvitationsAPI(id, options = { mode: 'resend' }) {
  return axiosRequest(`${BASE_URL}/v1/live-interview/${id}/send-invitations`, 'POST', options);
}

export function addAndInviteParticipantAPI(id, payload) {
  return axiosRequest(`${BASE_URL}/v1/live-interview/${id}/participants`, 'POST', payload);
}

export function getIceServersAPI() {
  return axios.get(`${BASE_URL}/v1/live-interview/ice-servers`);
}

export function cancelLiveInterviewAPI(id, reason = '') {
  return axiosRequest(`${BASE_URL}/v1/live-interview/${id}/cancel`, 'PUT', { reason });
}

export function endLiveInterviewAPI(id) {
  return axiosRequest(`${BASE_URL}/v1/live-interview/${id}/end`, 'PUT', {});
}

export function downloadLiveInterviewIcsAPI(id) {
  return axios.get(`${BASE_URL}/v1/live-interview/${id}/ics`, {
    responseType: 'blob',
  });
}

export function validateMeetingAccessAPI(meetingId, token = '') {
  const query = token ? `?token=${encodeURIComponent(token)}` : '';
  return axios.get(`${BASE_URL}/v1/live-interview/meeting/${meetingId}/access${query}`);
}

export function getPublicMeetingIcsUrl(meetingId, token = '') {
  return `${BASE_URL}/v1/live-interview/meeting/${meetingId}/ics?token=${encodeURIComponent(token)}`;
}

export default handleScheduleLiverInterviewAPI;
