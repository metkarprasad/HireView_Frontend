import axios from 'axios';

const axiosRequest = (url, method = 'GET', body, timeout = 15000, headers = {}) => {
  const token = localStorage.getItem('token');
  const mergedHeaders = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(typeof headers === 'object' && headers !== null ? headers : {}),
  };

  return axios({
    url,
    method,
    data: body,
    timeout,
    headers: mergedHeaders,
  });
};

export default axiosRequest;
