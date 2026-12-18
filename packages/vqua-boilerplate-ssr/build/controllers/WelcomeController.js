class WelcomeController {

  index(request, response) {

    response.send(200, 'WelcomeContainer', { props: {}, context: {} })

  }

  about(request, response) {

    response.send(200, 'WelcomeContainer', { props: { title: 'About the demo' } })

  }

}

module.exports = WelcomeController
