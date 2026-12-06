pipeline {
  agent any

  environment {
    IMAGE_TAG = "1.0"
  }

  stages {
    stage('Checkout') {
      steps {
        checkout scm
      }
    }

    stage('Build Docker Images') {
      steps {
        sh 'docker build -t daily-planner/auth-service:${IMAGE_TAG} ./services/auth-service'
        sh 'docker build -t daily-planner/diary-service:${IMAGE_TAG} ./services/diary-service'
        sh 'docker build -t daily-planner/planner-service:${IMAGE_TAG} ./services/planner-service'
        sh 'docker build -t daily-planner/api-gateway:${IMAGE_TAG} ./api-gateway'
        sh 'docker build -t daily-planner/frontend:${IMAGE_TAG} ./frontend'
      }
    }

    stage('Deploy to Kubernetes') {
      steps {
        sh 'kubectl apply -f k8s/'
        sh 'kubectl rollout status deployment/api-gateway -n daily-planner --timeout=120s'
        sh 'kubectl rollout status deployment/frontend -n daily-planner --timeout=120s'
      }
    }
  }
}