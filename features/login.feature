Feature: Login

  Background:
    Given a registered user
    And the login page is open

  Scenario: Valid credentials log the user in
    When the user logs in with the correct password
    Then the user is logged in

  Scenario: A wrong password is rejected
    When the user logs in with a wrong password
    Then a login error is shown
    And the user is not logged in
