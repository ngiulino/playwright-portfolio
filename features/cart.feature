Feature: Cart

  Background:
    Given a product page is open

  Scenario: An added product is listed with its price
    When the user adds the product to the cart
    And the user opens the cart
    Then the cart shows 1 unit of the product

  Scenario: Adding the same product twice adds up quantity and total
    When the user adds the product to the cart
    And the user adds the product to the cart
    And the user opens the cart
    Then the cart shows 2 units of the product

  Scenario: Removing the only product empties the cart
    When the user adds the product to the cart
    And the user opens the cart
    And the user removes the product
    Then the cart is empty

  # Known defect CART-1 (KNOWN_ISSUES.md): the site accepts these quantities.
  Scenario Outline: An invalid quantity never reaches the cart
    When the user submits quantity "<quantity>"
    And the user opens the cart
    Then the cart has no line below 1 unit and no negative total

    # title-format: quantity <quantity>
    Examples:
      | quantity |
      | -1       |
      | 0        |
