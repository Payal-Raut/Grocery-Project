pipeline {
    agent any

    stages {
        stage('Checkout') {
            steps {
                checkout scm
            }
        }

        stage('Backend Syntax & Tests') {
            steps {
                dir('backend') {
                    bat 'npm ci'
                    bat 'node -c server.js && node -c app.js'
                    bat 'npm test'
                }
            }
        }

        stage('Frontend Lint, Test & Build') {
            steps {
                dir('frontend') {
                    bat 'npm ci'
                    bat 'npm run lint'
                    bat 'npm test'
                    bat 'npm run build'
                }
            }
        }

        stage('Health Smoke Check (If Backend Running)') {
            steps {
                bat 'powershell -Command "try { Invoke-RestMethod http://localhost:5000/api/health } catch { Write-Output \'Backend offline during CI build - skipping live health probe\' }"'
            }
        }
    }
}