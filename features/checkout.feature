Feature: Checkout

  Scenario: A logged-in user places an order
    Given a registered user
    And the login page is open
    And the user logs in with the correct password
    And the user is logged in
    And a product page is open
    And the user adds the product to the cart
    And the user opens the cart
    When the user proceeds to checkout
    Then the order shows the product, its total and the delivery address
    When the user places the order and pays
    Then the order is confirmed
    When the user opens the cart
    Then the cart is empty

  Scenario: A guest cannot check out
    Given a product page is open
    And the user adds the product to the cart
    And the user opens the cart
    When the guest tries to check out
    Then the guest is asked to register or log in
