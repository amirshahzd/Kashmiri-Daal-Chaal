Feature: Customer registration

  As a new customer
  I want to create a customer account
  So that I can access the restaurant's services

  @registration
  Scenario: Successful registration of a new customer

    Given the customer is on the registration page
    When the customer submits valid unique registration details
    Then the customer account should be created
    And the customer should be authenticated
    And the customer should be redirected to the homepage