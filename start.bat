@echo off
echo Creating .env file...
(
echo IBM_API_KEY=eys7_ZBMltxg3g6BV1QJs1LlQjrl0EdqQq6Qrkl06oqu
echo IBM_PROJECT_ID=90c777b2-09cc-43bc-8a85-9c0c6292786a
echo IBM_MODEL_ID=ibm/granite-4-h-small
echo IBM_URL=https://eu-de.ml.cloud.ibm.com/ml/v1/text/chat?version=2023-05-29
echo IBM_IAM_URL=https://iam.cloud.ibm.com/identity/token
echo PORT=3000
) > .env
echo Installing dependencies...
call npm install
echo.
echo Starting StudyAgent on http://localhost:3000
node server.js
